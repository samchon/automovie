import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The rotation that turns one set of vectors onto another about their common
 * origin.
 *
 * Source: NVIDIA SOMA-X (01ab5b5, Apache-2.0), `soma/geometry/transforms.py`,
 * `align_vectors` with `compute_covariance`. One pair takes the shortest arc.
 * More take the least-squares rotation, with the first two vectors' normal as
 * one pair more.
 *
 * @param from The vectors to turn, metres, xyz triples.
 * @param to Their images, in the same order.
 */
export function alignHumanVectors(
  from: ArrayLike<number>,
  to: ArrayLike<number>,
): IAutoMovieQuaternion {
  if (from.length === 3)
    return AutoMovieGeometryMath.rotationBetween(
      { x: from[0]!, y: from[1]!, z: from[2]! },
      { x: to[0]!, y: to[1]!, z: to[2]! },
    );
  // The image of each axis under the covariance, by rows.
  const images: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  function add(p: ArrayLike<number>, q: ArrayLike<number>, at: number): void {
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j)
        images[3 * i + j] = images[3 * i + j]! + p[at + i]! * q[at + j]!;
  }
  for (let at: number = 0; at < from.length; at += 3) add(from, to, at);
  if (from.length > 3) {
    const p: number[] | null = measureNormal(from);
    const q: number[] | null = measureNormal(to);
    if (p !== null && q !== null) add(p, q, 0);
  }
  // Core's fit turns about the centres, so each axis comes with its opposite.
  return AutoMovieGeometryMath.prepareFitRigidMeshTransform(
    [1, 0, 0, 0, 1, 0, 0, 0, 1, -1, 0, 0, 0, -1, 0, 0, 0, -1],
    [0, 1, 2, 3, 4, 5],
  )([...images, ...images.map((x: number): number => -x)]).rotation;
}

/** The first two vectors' normal as long as the first, unless they are collinear. */
function measureNormal(vectors: ArrayLike<number>): number[] | null {
  const [a, b, c, d, e, f]: number[] = Array.from(
    { length: 6 },
    (_: unknown, i: number): number => vectors[i]!,
  );
  const normal: number[] = [
    b! * f! - c! * e!,
    c! * d! - a! * f!,
    a! * e! - b! * d!,
  ];
  const length: number = Math.hypot(...normal);
  if (!(length > COLLINEAR)) return null;
  const scale: number = Math.hypot(a!, b!, c!) / length;
  return normal.map((x: number): number => scale * x);
}

/** The source's 1e-9 square centimetres. */
const COLLINEAR: number = 1e-13;
