import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { sameInput } from "../span-recalling/sameInput";
import type { IBodyImage } from "./IBodyImage";
import type { IProblemImage } from "./IProblemImage";
import type { ISpanProblem } from "./ISpanProblem";
import type { imageBody } from "./imageBody";
import { sideOf } from "./sideOf";

/**
 * Show a problem as it is, or through one symmetry of the first body that moves in it. It is
 * `null` when that shows no problem of the same kind.
 *
 * A mirror turns all of space over, so every other body needs a mirror of its own. One
 * without a symmetry is only shown where nothing but its root is read and it does not move.
 * A turn of a rig onto itself leaves space and all other bodies as they are.
 *
 * @param symmetry Number of the symmetry, or -1 for the problem as it is.
 * @param imageOf Shows a body through a symmetry of its rig.
 */
export function imageProblem(
  { bodies, staging }: IAutoMovieResolvedStaging,
  problem: ISpanProblem,
  symmetry: number,
  imageOf: typeof imageBody,
): IProblemImage | null {
  const moves = ({ free, open }: ISpanProblem.IBody): boolean => free ||
    open.length > 0;
  const first: number = problem.bodies.find(moves)!.body;
  const map = symmetry < 0
    ? null
    : bodies[first]!.rig.rig.symmetries![symmetry]!.map;
  const hand: 1 | -1 = map?.type === "mirror" ? -1 : 1;
  const side: IAutoMovieQuaternion = map === null
    ? AutoMovieGeometryQuaternion.identity()
    : sideOf(map);
  // A mirror that turns the weight over shows no problem on the ground.
  if (
    hand < 0 &&
    problem.upright &&
    AutoMovieGeometryVector3.dot(side, staging.gravity) !== 0
  )
    return null;

  const images: Map<number, IBodyImage> = new Map();
  for (const one of problem.bodies) {
    const { rig } = bodies[one.body]!;
    const own: number = one.body === first
      ? symmetry
      : hand > 0
        ? -1
        : likeOf(one.body);
    if (
      hand < 0 &&
      own < 0 &&
      (moves(one) ||
      one.coordinates.length > 0 ||
      one.links.length > 1)
    )
      return null;
    const image: IBodyImage | null = imageOf(rig, own, hand, side);
    if (image === null) return null;
    images.set(one.body, image);
  }
  return { hand, side, bodies: images };

  /** Number of a mirror of another body: the same one for the same rig, or else its first. */
  function likeOf(body: number): number {
    const { rig } = bodies[body]!;
    if (rig.digest === bodies[first]!.rig.digest && sameInput(rig, bodies[first]!.rig)) return symmetry;
    return rig.rig.symmetries?.findIndex((one): boolean => one.map.type === "mirror") ??
      -1;
  }
}
