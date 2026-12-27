import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { massGroup } from "../frame-reading/massGroup";

/**
 * List the bodies of the links that {@link prepareFrameLeaves} names, in its order, without weighing any.
 *
 * A body can come more than once, and the world is -1.
 */
export function leafBodies(
  relations: readonly AutoMovieKinematicsFrameReading.IRelation[],
  frame: IAutoMovieResolvedFrame,
): readonly number[] {
  if (frame.type === "fixed") return [frame.body];
  if (
    frame.type === "loose" ||
    frame.rule.type === "held" ||
    frame.rule.type === "delayed" ||
    frame.rule.type === "base"
  )
    return [];
  if (frame.rule.type === "mass") return massGroup(relations, frame.bodies);
  const inner: readonly number[] = frame.of.flatMap((one) =>
    leafBodies(relations, one),
  );
  return frame.rule.type === "projected" ? [...inner, ...frame.bodies] : inner;
}
