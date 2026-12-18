import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAssembleSelectedHumanPosture } from "../../body-kinematics/prepareAssembleSelectedHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
import { prepareHumanFootRotation } from "../../foot-support/prepareHumanFootRotation";
import { isLevelFlightSupport } from "./isLevelFlightSupport";
import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { refuseFlightLanding } from "./refuseFlightLanding";
import type { IFlightLandFoot } from "./IFlightLandFoot";

/**
 * Place each bearing foot of a landing where the touchdown shows it.
 *
 * A sole that arrives level keeps its place. A foot still on its ball with the
 * heel raised, as the push left it, touches with the ball and lowers the heel
 * about it.
 *
 * @param context The performer.
 * @param touchdown The posture at the touchdown, the ground's height, the
 *   soles' targets and the clock second.
 * @param path The address of the soles' targets, for the findings.
 * @returns A reader of one side's planted ankle, or its finding.
 */
export function prepareFlightLandFoot(
  context: IAutoMovieMotionHumanActionContext,
  touchdown: {
    readonly posture: IAutoMovieMotionHumanPosture;
    readonly plane: number;
    readonly time: number;
    readonly target?: Partial<IAutoMovieMotionHumanBase.IFootTargets>;

    /** How far a target may turn from its displayed sole, degrees; any when absent. */
    readonly attitude?: number;
  },
  path: string,
): (
  side: AutoMovieHumanSide,
) => IAutoMovieResult<IFlightLandFoot, IAutoMovieMotionError, null> {
  const { plane, target }: typeof touchdown = touchdown;
  const time: number = context.offset + touchdown.time;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
    "leftFoot",
    "rightFoot",
    ...(["ballLeft", "ballRight", "heelLeft", "heelRight"] as const).map(
      (socket) => body.surfaces.sockets[socket].bone,
    ),
  ])(prepareAssembleSelectedHumanPosture(body, body.skeleton.bones)(touchdown.posture).pose);

  return (
    side: AutoMovieHumanSide,
  ): IAutoMovieResult<IFlightLandFoot, IAutoMovieMotionError, null> => {
    const bone: IAutoMovieResolvedBone =
      bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!;
    const offset: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "sole")();
    const shown: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, offset),
    );
    const site: IAutoMovieMotionHumanBase.IFootTargets[AutoMovieHumanSide] | undefined =
      target?.[side];
    if (site !== undefined && site.type !== "world")
      return refuseFlightLanding(
        `${path}.${side}`,
        site,
        `the ${side} sole needs a fixed world target`,
        time,
        shown,
      );
    if (site !== undefined && touchdown.attitude !== undefined) {
      const turn: number =
        AutoMovieCoreQuaternion.angle(site.transform.rotation, bone.worldRotation) /
        AutoMovieCoreQuaternion.DEG2RAD;
      if (turn > touchdown.attitude)
        return refuseFlightLanding(
          `${path}.${side}`,
          turn,
          `the displayed ${side} sole must meet its target's attitude`,
          time,
          shown,
        );
    }
    const frame: IAutoMovieRigidTransform = site === undefined
      ? { position: { ...shown, y: plane }, rotation: bone.worldRotation }
      : site.transform;
    if (
      isLevelFlightSupport(frame) &&
      AutoMovieCoreVector3.distance(shown, frame.position) <=
        AutoMovieCoreFilmTolerance.SITE
    )
      return {
        success: true,
        value: {
          ankle: AutoMovieCoreVector3.subtract(
            frame.position,
            AutoMovieCoreQuaternion.rotateVector(frame.rotation, offset),
          ),
          rotation: frame.rotation,
          height: frame.position.y,
        },
      };

    const suffix: "Left" | "Right" = side === "left" ? "Left" : "Right";
    const ball: IAutoMovieVector3 = point(`ball${suffix}`);
    const heel: IAutoMovieVector3 = point(`heel${suffix}`);
    const local: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(bone.worldRotation),
      AutoMovieCoreVector3.subtract(ball, bone.worldPosition),
    );
    const flat: IAutoMovieQuaternion = site === undefined
      ? prepareHumanFootRotation(humanFootHeading(bone.worldRotation), 0)(0)
      : site.transform.rotation;
    const height: number = frame.position.y;
    // The ball stands where the flat foot holds it: as high above the plane as
    // it stands above the sole, so the heel lowers onto the plane.
    const contact: IAutoMovieVector3 = site === undefined
      ? {
          ...ball,
          y:
            plane +
            AutoMovieCoreQuaternion.rotateVector(flat, local).y -
            AutoMovieCoreQuaternion.rotateVector(flat, offset).y,
        }
      :AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.subtract(
            site.transform.position,
            AutoMovieCoreQuaternion.rotateVector(flat, offset),
          ),
          AutoMovieCoreQuaternion.rotateVector(flat, local),
        );
    const ankle: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      contact,
      AutoMovieCoreQuaternion.rotateVector(flat, local),
    );
    const sole: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      ankle,
      AutoMovieCoreQuaternion.rotateVector(flat, offset),
    );
    if (
      !isLevelFlightSupport({ position: sole, rotation: flat }) ||
      AutoMovieCoreVector3.distance(ball, contact) > AutoMovieCoreFilmTolerance.SITE ||
      Math.abs(sole.y - height) > AutoMovieCoreFilmTolerance.SITE ||
      heel.y < height - AutoMovieCoreFilmTolerance.SITE
    )
      return refuseFlightLanding(
        `${path}.${side}`,
        frame.position,
        `the displayed ${side} sole, or its ball with the heel raised, must arrive on a level world target`,
        time,
        ball,
      );
    return {
      success: true,
      value: {
        ankle,
        rotation: flat,
        height,
        touch: { contact, rotation: bone.worldRotation, ball: local },
      },
    };
  };

  function point(
    socket: `${"ball" | "heel"}${"Left" | "Right"}`,
  ): IAutoMovieVector3 {
    const frame: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.sockets[socket];
    return AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
      frame,
    )(bones[AutoMovieCoreBoneIndex[frame.bone]]!);
  }
}
