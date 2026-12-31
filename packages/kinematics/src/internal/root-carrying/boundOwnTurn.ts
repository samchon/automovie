import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { cutAtPartings } from "../frame-moving/cutAtPartings";
import { SHORTER } from "../least-work/SHORTER";
import { attitudeVariation } from "../least-work/attitudeVariation";
import { curveStretch } from "../least-work/curveStretch";
import { listBoundChain } from "../mass-movement/listBoundChain";
import { findPieces } from "../pose-joining/findPieces";
import { boundLinks } from "../staged-motion/boundLinks";

/**
 * Bound how a root turns in the world over a part, or answer `null` where nothing bounds it.
 *
 * The place of the root does not turn it, so its knots may lie inside the part.
 */
export function boundOwnTurn(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  part: IAutoMovieMotionInterval,
  lookup = boundOwnTurn.prepare(pieces),
): Float64Array | null {
  const own = lookup.original(body, part.start + (part.end - part.start) / 2, "right");
  if (own === null || own.attitude === null || part.start < own.interval.start || own.interval.end < part.end)
    return null;
  if (own.holder === -1) {
    const stretch: ReturnType<typeof curveStretch> = curveStretch(own.attitude, part);
    return stretch === null ? SHORTER : attitudeVariation(stretch);
  }
  const entries = lookup.afterPartings();
  const chain: ReturnType<typeof listBoundChain> = listBoundChain(
    staging,
    (one, second) => {
      const found: IAutoMovieResolvedPieces | null = entries(one, second, "right");
      if (found === null) return undefined;
      return one === body ? { ...found, place: standCurve("place", [0, 0, 0], found.interval) } : found;
    },
    { body, link: 0 },
    part,
  );
  // A holder that moves by a rule is no link of the chain, and the chain then begins with the body itself.
  if (chain === null || chain.length < 2) return null;
  return boundLinks(chain, part, true)?.[0]?.turn ?? SHORTER;
}

export namespace boundOwnTurn {
  /** Prepare the holder chain lookup only when a held part asks for it. */
  export function prepare(pieces: readonly IAutoMovieResolvedPieces[]) {
    const original = findPieces.reader(pieces);
    let divided: typeof original | undefined;
    const afterPartings = (): typeof original => {
      if (!divided) {
        const cut = cutAtPartings(pieces);
        divided = cut === pieces ? original : findPieces.reader(cut);
      }
      return divided;
    };
    return { original, afterPartings };
  }
}
