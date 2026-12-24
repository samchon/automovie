import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IReadSource } from "../staging-reading/IReadSource";
import { addFrameEnds } from "../staging-reading/addFrameEnds";
import { findWays } from "../staging-reading/findWays";
import { heldFrames } from "./heldFrames";
import { unknownNumbers } from "./unknownNumbers";

/**
 * Tell which unknowns decide a value that a statement keeps.
 *
 * A direction is measured between both frames of its statement. A frame that stays is a
 * place in the world.
 *
 * @param roots The numbering of the unknowns, by `numberUnknowns`.
 */
export function keptUnknowns(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  reads: IAutoMovieResolvedReads,
  statement: number,
  { moment, of }: IAutoMovieResolvedReads.IValue,
): ReadonlySet<number> {
  if (of.type === "direction")
    return new Set<number>(reads.statements[statement]!.unknowns.flatMap((
    one,
  ) => unknownNumbers(roots, one)));
  const source: IReadSource = { ends: [], unknowns: [], world: true };
  const named = { loose: new Set<number>(), masses: new Set<number>() };
  for (
    const frame of
    heldFrames(staging.statements[statement]!.frames[of.frame]!, moment)
  )
    addFrameEnds(staging, named, source, frame);
  return findWays(staging, roots, [], {
    compared: [source],
    moved: null,
    lets: "none",
  }).reads;
}
