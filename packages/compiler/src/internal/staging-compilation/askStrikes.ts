import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ILedStrike } from "./ILedStrike";
import type { IMovement } from "./IMovement";
import type { IMoving } from "./IMoving";
import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { findingsOf } from "./findingsOf";
import { frameMotion } from "./frameMotion";
import { keptFrames } from "./keptFrames";
import { placeFramesIn } from "./placeFramesIn";
import { readPose } from "./readPose";
import { relativeMotion } from "./relativeMotion";
import { restateAim } from "./restateAim";
import { speedOfStrike } from "./speedOfStrike";
import { strikesOf } from "./strikesOf";

/**
 * Ask the end of each strike for the speed that its struck body needs, as if the author had stated it.
 *
 * The speed belongs to the pose at the contact, because the pose decides which masses stand behind the
 * end. So another pose is asked again. The error that is allowed is that of the struck body, less what
 * the rebound adds to it.
 *
 * Without friction only the speed along the push counts. Sideways the end then goes with its target.
 *
 * @param timed The staging in which the strikes are turned and no speed was asked yet.
 * @param pieces The movement in which the struck bodies are finished.
 * @param poseAt Gives all bodies at the second of a strike.
 */
export function askStrikes(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  strikes: readonly ILedStrike[],
  poseAt: (second: number) => IAutoMovieStagingResult<IAutoMovieResolvedPose>,
): IAutoMovieStagingResult<ITimed> {
  const { passes, staging, schedule } = timed;
  let asked: ITimed = timed;
  for (const { statement, pushed } of strikes) {
    const { frames, from } = staging.statements[statement]!;
    const second: number = schedule.seconds[from]!;
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = poseAt(
      second,
    );
    if (!pose.success) return pose;
    const needed: ReturnType<typeof speedOfStrike> = speedOfStrike(
      timed,
      { pieces },
      pose.value,
      statement,
      pushed,
    );
    findingsOf(needed).forEach((finding) => passes.tell(finding, second));
    if (!needed.value) continue;
    const { velocity, along } = needed.value;

    const side: "left" | "right" = second === schedule.seconds[0]
      ? "right"
      : "left";
    const around: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [frames[0]!],
      second,
      side,
    );
    if (!around.success) return around;
    const kept: ReturnType<typeof keptFrames> = keptFrames(
      timed,
      [frames[1]!],
      second,
      side,
      (at) =>
        at === second
          ? pose
          : readPose({
              passes,
              staging,
              pieces,
              bodies: staging.bodies.keys(),
              second: at,
              side: "left",
            }),
    );
    if (!kept.success) return kept;
    const end: ReturnType<typeof placeFramesIn> = placeFramesIn({
      passes,
      staging,
      pose: pose.value,
      frames: [frames[1]!],
      relations: activeAt(staging, schedule.seconds, second),
      kept: kept.value,
    });
    if (!end.success) return end;
    const target: IMoving = around.value[0]!;
    const { rates } = relativeMotion(target, {
      at: end.value[0]!.at,
      velocity: { linear: velocity, angular: target.velocity.angular },
    }).place;
    const seen: IAutoMovieVector3 = {
      x: rates[0]!,
      y: rates[1]!,
      z: rates[2]!,
    };
    const linear: IAutoMovieVector3 = along === null
      ? seen
      : alongOnly(
          seen,
          AutoMovieGeometryQuaternion.rotateVector(
            AutoMovieGeometryQuaternion.inverse(target.at.rotation),
            along,
          ),
        );
    const { response } = strikesOf(timed, statement).find(
      ({ kind }) => kind !== "end",
    )!;
    asked = restateAim(asked, statement, (now) => ({
      ...now,
      aim: { ...now.aim, velocity: { ...now.aim.velocity, linear }, speedTolerance: pushed.tolerance / (1 + response.restitution) },
    }));
  }
  return { success: true, value: asked };
}

/** The part of a speed along a unit direction. */
function alongOnly(
  speed: IAutoMovieVector3,
  direction: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(
    direction,
    AutoMovieGeometryVector3.dot(speed, direction),
  );
}
