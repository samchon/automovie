import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { refuseFlightLanding } from "../../jump/refuseFlightLanding";
import { prepareAdmitHumanLimbReach } from "../../limb-chain-placement/prepareAdmitHumanLimbReach";

const SUFFIX: Readonly<Record<AutoMovieHumanSide, "Left" | "Right">> = {
  left: "Left",
  right: "Right",
};

/** What a landing's legs are checked against. */
export interface IFlightLandLegs {
  /** The seconds the root's course turns at, the touchdown first. */
  readonly times: readonly number[];

  /** The feet that bear. */
  readonly sides: readonly AutoMovieHumanSide[];

  /** The height of their support, world metres. */
  readonly ground: number;
}

/**
 * Admit a landing's legs where its course turns.
 *
 * Every bearing leg must reach its planted foot. On one foot, its toe may not
 * sink under the support and the other foot must stay clear of it once the body
 * has touched.
 *
 * @param context The performer.
 * @param read The landing's posture at a second of the performer's clock.
 * @param legs The seconds, the bearing feet and their support.
 * @returns Nothing, or the first finding.
 */
export function admitFlightLandLegs(
  context: IAutoMovieMotionHumanActionContext,
  read: (t: number) => IAutoMovieMotionHumanPosture,
  { times, sides, ground }: IFlightLandLegs,
): IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const reaches: readonly (readonly [
    AutoMovieHumanSide,
    ReturnType<typeof prepareAdmitHumanLimbReach>,
  ])[] = sides.map(
    (side) => [side, prepareAdmitHumanLimbReach(body, `${side}Leg`)] as const,
  );
  for (const time of times) {
    const key: IAutoMovieMotionHumanPosture = read(time);
    const pose: IAutoMoviePose = assemble({ ...key, limbs: {} }).pose;
    for (const [side, admit] of reaches) {
      const admitted: ReturnType<typeof admit> = admit(pose, {
        ...key.limbs[`${side}Leg`]!,
        reach: "exact",
      });
      if (!admitted.success)
        return {
          ...admitted,
          errors: admitted.errors.map((finding) => ({
            ...finding,
            location: { filmTime: context.offset + time, ...finding.location },
          })),
        };
    }
  }

  const [bearing]: readonly AutoMovieHumanSide[] = sides;
  if (sides.length !== 1 || bearing === undefined)
    return { success: true, value: undefined };
  const free: "Left" | "Right" = SUFFIX[bearing === "left" ? "right" : "left"];
  const toe: AutoMovieHumanoidSocket = `toe${SUFFIX[bearing]}`;
  const soles: readonly AutoMovieHumanoidSocket[] = [
    `heel${free}`,
    `ball${free}`,
    `toe${free}`,
  ];
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    [toe, ...soles].map((socket) => body.surfaces.sockets[socket].bone),
  );
  for (const time of times) {
    const solved: ReturnType<typeof resolve> = resolve(read(time));
    if (solved.admission?.success === false) return solved.admission;
    const bones: IAutoMovieResolvedBones = bonesOf(solved.pose);
    const point = (socket: AutoMovieHumanoidSocket): IAutoMovieVector3 => {
      const frame: IAutoMovieHumanoidSurfaces.IFrame =
        body.surfaces.sockets[socket];
      return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        frame,
      )(bones[AutoMovieCoreBoneIndex[frame.bone]]!);
    };
    const tip: IAutoMovieVector3 = point(toe);
    if (tip.y - ground < -AutoMovieCoreFilmTolerance.RIGID)
      return refuseFlightLanding(
        toe,
        tip.y - ground,
        "the bearing toe must stay above the support",
        context.offset + time,
        tip,
      );
    if (time === times[0]) continue;
    for (const socket of soles) {
      const shown: IAutoMovieVector3 = point(socket);
      if (shown.y - ground <= AutoMovieCoreFilmTolerance.RIGID)
        return refuseFlightLanding(
          socket,
          shown.y - ground,
          "the other leg must clear the support throughout the landing",
          context.offset + time,
          shown,
        );
    }
  }
  return { success: true, value: undefined };
}
