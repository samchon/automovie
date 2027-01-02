import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { IJointPart } from "./IJointPart";
import { cutJoints } from "./cutJoints";

/**
 * Prepare to cut a time at the knots of coordinates of one body, once for everything that asks for the same ones.
 *
 * The least, the greatest, the speed and the acceleration of a coordinate all look at the same cubics.
 *
 * @param own Gives the pieces of the body, in the order of the movement.
 */
export function prepareJoints(
  own: () => readonly IAutoMovieResolvedPieces[],
  body: number,
): (
  coordinates: readonly number[],
  interval: IAutoMovieMotionInterval,
) => readonly IJointPart[] {
  interface ICoordinateNode {
    next?: Map<number, ICoordinateNode>;
    start?: number;
    end?: number;
    parts?: readonly IJointPart[];
    intervals?: Map<number, Map<number, readonly IJointPart[]>>;
  }
  const root: ICoordinateNode = {};
  return (coordinates, interval) => {
    let node: ICoordinateNode = root;
    for (let i: number = 0; i < coordinates.length; ++i) {
      const coordinate: number = coordinates[i]!;
      node.next ??= new Map();
      let child: ICoordinateNode | undefined = node.next.get(coordinate);
      if (child === undefined) {
        child = {};
        node.next.set(coordinate, child);
      }
      node = child;
    }
    // Most checks share one window. Claim its keys before own() can reenter,
    // but publish parts only after a successful cut.
    const { start, end } = interval;
    node.start ??= start;
    node.end ??= end;
    if (sameKey(node.start, start) && sameKey(node.end, end)) {
      node.parts ??= cutJoints(own(), body, coordinates, interval);
      return node.parts;
    }
    node.intervals ??= new Map();
    let byEnd: Map<number, readonly IJointPart[]> | undefined =
      node.intervals.get(start);
    if (byEnd === undefined) {
      byEnd = new Map();
      node.intervals.set(start, byEnd);
    }
    let parts: readonly IJointPart[] | undefined = byEnd.get(end);
    if (parts === undefined) {
      parts = cutJoints(own(), body, coordinates, interval);
      byEnd.set(end, parts);
    }
    return parts;
  };
}

/** Match Map keys, including signed zero and NaN. */
function sameKey(left: number, right: number): boolean {
  return left === right || Object.is(left, right);
}
