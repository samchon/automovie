import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Recover the origin and inverse of one root at a key pose.
 *
 * @param probe Four posed positions per root, in metres.
 * @param index Root in attachment order.
 * @returns The frame, or null for a collapsed basis.
 */
export function readHumanAttachmentFrame(probe: Float64Array, index: number) {
  const p0: number = 12 * index;
  const ox: number = probe[p0]!;
  const oy: number = probe[p0 + 1]!;
  const oz: number = probe[p0 + 2]!;
  const x: AutoMovieVector3Tuple = [
    probe[p0 + 3]! - ox,
    probe[p0 + 4]! - oy,
    probe[p0 + 5]! - oz,
  ];
  const y: AutoMovieVector3Tuple = [
    probe[p0 + 6]! - ox,
    probe[p0 + 7]! - oy,
    probe[p0 + 8]! - oz,
  ];
  const z: AutoMovieVector3Tuple = [
    probe[p0 + 9]! - ox,
    probe[p0 + 10]! - oy,
    probe[p0 + 11]! - oz,
  ];
  const solve = AutoMovieGeometrySolidVector.prepareSolve3(x, y, z);
  return solve === null ? null : { ox, oy, oz, solve };
}
