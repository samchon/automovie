import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { UP } from "../../../reference-frames/UP";
import {
  STEP as HUMAN_SEGMENT_CLOCK_STEP,
} from "../../../action-placement/human-segment-clock/STEP";
import { entryRefusal } from "./entryRefusal";
import { planeRefusal } from "./planeRefusal";
import { clockRefusal } from "./clockRefusal";
import { REFINEMENT_RADIANS } from "./REFINEMENT_RADIANS";

/** Reuse the outgoing ground frame after admitting an adjacent two-sole slide. */
export function continuedPlane(
  entry: IAutoMovieMotionHumanEntryState,
  requested: IAutoMovieRigidTransform,
  duration: number,
): IAutoMovieRigidTransform {
  const from: IAutoMovieMotionHumanEntryState.IFrom | undefined = entry.from;
  if (from === undefined)
    throw entryRefusal("a sliding entry needs a preceding placed action");
  if (from.offset + from.motion.end !== entry.time ||
    Math.min(from.motion.end, duration) < 2 * HUMAN_SEGMENT_CLOCK_STEP)
    throw clockRefusal("the sliding actions must meet at the preceding action's end with a pose-rate window on each side", duration);

  const left: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find(({ part }): boolean => part === "leftFoot");
  const right: IAutoMovieMotionHumanEntryState.ISupport | undefined =
    entry.supports.find(({ part }): boolean => part === "rightFoot");
  if (entry.supports.length !== 2 || left?.kind !== "bear" || right?.kind !== "bear" ||
    left.support.kind !== "ground" || right.support.kind !== "ground" ||
    left.support.frame === undefined || right.support.frame === undefined)
    throw entryRefusal("a sliding entry needs both soles bearing on a fixed inclined plane");

  const plane: IAutoMovieRigidTransform = left.support.frame;
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    plane.rotation,
    UP,
  );
  for (const frame of [right.support.frame, requested]) {
    const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      UP,
    );
    const separation: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(frame.position, plane.position),
      normal,
    );
    if (AutoMovieEngineVector3.dot(direction, normal) < Math.cos(REFINEMENT_RADIANS) ||
      Math.abs(separation) > AutoMovieEngineFilmTolerance.REFINEMENT)
      throw planeRefusal("a sliding entry needs the same fixed bearing plane", frame);
  }
  return plane;
}
