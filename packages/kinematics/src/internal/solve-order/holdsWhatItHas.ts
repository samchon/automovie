import {
  AutoMovieGeometryRigReadingOperations as Reading,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStaging,
} from "@automovie/interface";

import { directionsBetween } from "../frame-moving/directionsBetween";
import { sameAxes } from "../staging-reading/sameAxes";
import { splitFrame } from "../staging-reading/splitFrame";

/**
 * Whether every pose of one second meets a relation, so that it decides none of them.
 *
 * At the moment from which a frame stays, the frame that stays is the moving one itself. When the
 * other side is carried by the same axes, both never move against each other there. The relation
 * then holds what is there already, unless it asks for another place or turn than that.
 */
export function holdsWhatItHas(
  { statement, frames }: IAutoMovieResolvedStatement,
  { distance, angle }: IAutoMovieStaging["tolerance"],
  seconds: Float64Array,
  second: number,
): boolean {
  if (statement.type !== "relation" || statement.meet !== "frames") return false;
  const [a, b]: readonly splitFrame.ISplit[] = frames.slice(0, 2).map(
    (frame: IAutoMovieResolvedFrame): splitFrame.ISplit => splitAt(frame, seconds, second),
  );
  if (!sameAxes(a!.root, b!.root)) return false;
  const six: Float64Array = directionsBetween(a!.offset, b!.offset);
  return Reading.DIRECTION_NAMES.every((name, index: number): boolean => {
    const direction = statement.hold?.[name];
    if (direction?.type === "open") return true;
    if (direction !== undefined && (direction.type !== "held" || typeof direction.value !== "number")) return false;
    return Math.abs(six[index]! - (typeof direction?.value === "number" ? direction.value : 0)) <= (index < 3 ? distance : angle);
  });
}

/** Read a frame in the axes that carry it at one second, through every frame that stays from then on. */
function splitAt(
  frame: IAutoMovieResolvedFrame,
  seconds: Float64Array,
  second: number,
): splitFrame.ISplit {
  const { root, offset }: splitFrame.ISplit = splitFrame(frame);
  if (root.type !== "derived" || root.rule.type !== "held" || seconds[root.moment] !== second)
    return { root, offset };
  const inner: splitFrame.ISplit = splitAt(root.of[0]!, seconds, second);
  return { root: inner.root, offset: Rigid.prepareCompose(inner.offset)(offset) };
}
