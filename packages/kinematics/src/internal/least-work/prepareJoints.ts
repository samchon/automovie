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
    readonly next: Map<number, ICoordinateNode>;
    readonly intervals: Map<number, Map<number, readonly IJointPart[]>>;
  }
  const root: ICoordinateNode = { next: new Map(), intervals: new Map() };
  return (coordinates, interval) => {
    let node: ICoordinateNode = root;
    for (let i: number = 0; i < coordinates.length; ++i) {
      const coordinate: number = coordinates[i]!;
      let child: ICoordinateNode | undefined = node.next.get(coordinate);
      if (child === undefined) {
        child = { next: new Map(), intervals: new Map() };
        node.next.set(coordinate, child);
      }
      node = child;
    }
    let byEnd: Map<number, readonly IJointPart[]> | undefined =
      node.intervals.get(interval.start);
    if (byEnd === undefined) {
      byEnd = new Map();
      node.intervals.set(interval.start, byEnd);
    }
    let parts: readonly IJointPart[] | undefined = byEnd.get(interval.end);
    if (parts === undefined) {
      parts = cutJoints(own(), body, coordinates, interval);
      byEnd.set(interval.end, parts);
    }
    return parts;
  };
}
