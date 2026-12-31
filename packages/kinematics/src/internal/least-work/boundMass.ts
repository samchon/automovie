import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { RateBound } from "../mass-movement/RateBound";
import { listBoundChain } from "../mass-movement/listBoundChain";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import { boundLinks } from "../staged-motion/boundLinks";
import type { prepareWeights } from "../tree-sweep/prepareWeights";

/**
 * Bound the rates of the common mass of some bodies, with world axes, over a part without a knot.
 *
 * It is the mean of the centres of all links by their weight, and each centre is fixed in its link.
 *
 * @param group Every body that counts all along the part.
 * @returns `null` for a body without a place there, and for masses of 0 together.
 */
export function boundMass(
  staging: IAutoMovieResolvedStaging,
  placement: (body: number, second: number) => IAutoMovieResolvedPieces | undefined,
  weigh: ReturnType<typeof prepareWeights>,
  group: readonly number[],
  part: IAutoMovieMotionInterval,
): RateBound {
  const place: Float64Array = new Float64Array(5);
  let total: number = 0;
  for (const body of group) {
    const { rig } = staging.bodies[body]!;
    const chain = listBoundChain(staging, placement, { body, link: 0 }, part);
    if (chain === null) return null;
    const rows = boundLinks(
      chain.map((one, index: number) => (index === chain.length - 1
        ? { ...one, links: [...rig.links.keys()] }
        : one)),
      part,
      true,
    );
    if (rows === null) return "shorter";
    for (const [link, { mass, centre }] of weigh(rig).masses.entries()) {
      if (mass === 0) continue;
      const own = rows[link]!;
      const arm: number = AutoMovieGeometryVector3.length(centre);
      total += mass;
      for (let order: number = 0; order < place.length; ++order)
        place[order]! += mass * (own.place[order]! + arm * own.turn[order]!);
    }
  }
  return total > 0
    ? {
        place: place.map((value: number): number => ((1 + BOUND_ROUNDING) * value) / total),
        turn: Float64Array.of(1, 0, 0, 0, 0),
      }
    : null;
}
