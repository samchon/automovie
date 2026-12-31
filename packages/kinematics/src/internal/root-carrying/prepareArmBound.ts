import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { cutAtPartings } from "../frame-moving/cutAtPartings";
import { boundMass } from "../least-work/boundMass";
import type { ITimed } from "../leg-solving/ITimed";
import type { RateBound } from "../mass-movement/RateBound";
import { listBoundChain } from "../mass-movement/listBoundChain";
import { findPieces } from "../pose-joining/findPieces";
import { prepareWeights } from "../tree-sweep/prepareWeights";

/**
 * Prepare to bound the common mass of some bodies as the root of one of them sees it.
 *
 * That root is taken as the world, so neither its place nor its turn counts. The answer is `null` where a body
 * does not hang on that root, or where a link on the way to it has come off.
 *
 * @param pieces The movement from which the mass is read.
 * @param body The body whose root is taken as the world.
 */
export function prepareArmBound(
  { staging, passes }: Pick<ITimed, "staging" | "passes">,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
): (bodies: Int32Array, part: IAutoMovieMotionInterval) => RateBound {
  const weigh: ReturnType<typeof prepareWeights> = passes.weighRig ?? prepareWeights();
  const standing: Map<IAutoMovieResolvedPieces, IAutoMovieResolvedPieces> = new Map();
  let entries: ReturnType<typeof findPieces.prepare> | undefined;
  const placement = (one: number, second: number): IAutoMovieResolvedPieces | undefined => {
    entries ??= findPieces.prepare(cutAtPartings(pieces));
    const found: IAutoMovieResolvedPieces | null = entries.at(one, second, "right");
    if (found === null) return undefined;
    if (one !== body) return found;
    let still: IAutoMovieResolvedPieces | undefined = standing.get(found);
    if (still === undefined) {
      still = {
        ...found,
        holder: -1,
        place: standCurve("place", [0, 0, 0], found.interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], found.interval),
      };
      standing.set(found, still);
    }
    return still;
  };
  return (bodies, part) => {
    for (const one of bodies) {
      const chain: ReturnType<typeof listBoundChain> = listBoundChain(staging, placement, { body: one, link: 0 }, part);
      if (chain === null || chain[0]!.curves.body !== body || chain.some(({ curves }) => curves.parted?.length))
        return null;
    }
    return boundMass(staging, placement, weigh, [...bodies], part);
  };
}
