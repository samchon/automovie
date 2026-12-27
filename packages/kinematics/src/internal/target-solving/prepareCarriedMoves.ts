import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { unknownNumbers } from "../solve-order/unknownNumbers";
import type { IBodyHolder } from "../staging-reading/IBodyHolder";
import { limitUnknowns } from "../staging-reading/limitUnknowns";
import { listAtoms } from "../staging-reading/listAtoms";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { prepareWays } from "../staging-reading/prepareWays";
import { prepareWishes } from "../staging-reading/prepareWishes";
import { readSources } from "../staging-reading/readSources";
import { walkUp } from "../staging-reading/walkUp";

/**
 * Prepare to tell whether a statement lets something move that takes a carried body along.
 *
 * Such a body has no movement of its own. What the statement compares is seen through its
 * holders, as the order of the solve sees it, so what moves both sides alike does not count, and
 * nor does a joint that the statement leaves out. A body that the world holds is moved by nothing.
 *
 * @param carried What holds each carried body whole.
 * @param open The freedoms that may move.
 */
export function prepareCarriedMoves(
  staging: IAutoMovieResolvedStaging,
  carried: ReadonlyMap<number, { readonly holder: IBodyHolder }>,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
): (statement: number, body: number) => boolean {
  const roots: Int32Array = numberUnknowns(staging);
  const holders: readonly (IBodyHolder | null)[] = staging.bodies.map(
    (_, body) => carried.get(body)?.holder ?? null,
  );
  const wished = prepareWishes(staging);
  const ways: ReturnType<typeof prepareWays> = prepareWays(
    staging,
    roots,
    holders,
  );
  const free: ReadonlySet<number> = new Set(
    open.flatMap((one) => unknownNumbers(roots, one)),
  );
  const chains: Map<number, readonly number[]> = new Map();
  const moves: Map<number, ReadonlySet<number>> = new Map();
  const chainOf = (body: number): readonly number[] => {
    let chain: readonly number[] | undefined = chains.get(body);
    if (chain === undefined)
      chains.set(body, chain = [...walkUp(staging, roots, holders, { body, link: holders[body]!.link }).unknowns].filter((
        one,
      ) => free.has(one)));
    return chain;
  };
  const movedBy = (statement: number): ReadonlySet<number> => {
    let may: ReadonlySet<number> | undefined = moves.get(statement);
    if (may === undefined) {
      const resolved = staging.statements[statement]!;
      const atoms = listAtoms(resolved);
      moves.set(
        statement,
        may = limitUnknowns(staging, roots, resolved, atoms, ways(readSources(staging, roots, resolved, atoms, wished)).may),
      );
    }
    return may;
  };
  return (statement, body) => {
    const chain: readonly number[] = chainOf(body);
    if (chain.length === 0) return false;
    const may: ReadonlySet<number> = movedBy(statement);
    return chain.some((one) => may.has(one));
  };
}
