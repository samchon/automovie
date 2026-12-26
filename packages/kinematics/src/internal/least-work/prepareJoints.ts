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
 */
export function prepareJoints(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
): (coordinates: readonly number[], interval: IAutoMovieMotionInterval) => readonly IJointPart[] {
  let own: readonly IAutoMovieResolvedPieces[] | undefined;
  const known: Map<string, readonly IJointPart[]> = new Map();
  return (coordinates, interval) => {
    const key: string = `${coordinates.join()}/${interval.start}/${interval.end}`;
    let parts: readonly IJointPart[] | undefined = known.get(key);
    if (parts === undefined) {
      own ??= pieces.filter((one: IAutoMovieResolvedPieces): boolean => one.body === body);
      parts = cutJoints(own, body, coordinates, interval);
      known.set(key, parts);
    }
    return parts;
  };
}
