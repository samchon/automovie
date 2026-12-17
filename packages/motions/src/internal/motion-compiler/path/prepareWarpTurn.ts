import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanPostureLinkFrame } from "../../reference-frames/prepareHumanPostureLinkFrame";
import { readHumanPostureRootFrame } from "../../reference-frames/readHumanPostureRootFrame";

/**
 * Prepare how far the frame of a displacement has turned from its landing.
 *
 * A displacement declared in the root's or the shoulder's frame turns with that
 * frame. One in the world's frame does not turn.
 *
 * @param context The performer.
 * @param frame The frame the displacement is added in.
 * @param side The effector's side, for the shoulder.
 * @param landing The posture beneath at the landing.
 */
export function prepareWarpTurn(
  context: IAutoMovieMotionHumanActionContext,
  frame: "world" | "root" | "shoulder",
  side: AutoMovieHumanSide,
  landing: IAutoMovieMotionHumanPosture,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieQuaternion {
  if (frame === "world") {
    const still: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
    return (): IAutoMovieQuaternion => still;
  }
  const placed: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieRigidTransform =
    frame === "root"
      ? readHumanPostureRootFrame
      : prepareHumanPostureLinkFrame(
          context.body,
          side === "left" ? "leftShoulder" : "rightShoulder",
        );
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    placed(landing).rotation,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieQuaternion =>
    AutoMovieCoreQuaternion.multiply(placed(posture).rotation, inverse);
}
