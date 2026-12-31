import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { unknownNumbers } from "../solve-order/unknownNumbers";
import type { IBodyHolder } from "../staging-reading/IBodyHolder";
import { limitUnknowns } from "../staging-reading/limitUnknowns";
import { listAtoms } from "../staging-reading/listAtoms";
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
  roots: Int32Array,
  carried: ReadonlyMap<number, { readonly holder: IBodyHolder }>,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
): ICarriedMoves {
  const holders: readonly (IBodyHolder | null)[] = staging.bodies.map(
    (_, body) => carried.get(body)?.holder ?? null,
  );
  let wished: ReturnType<typeof prepareWishes> | undefined;
  let ways: ReturnType<typeof prepareWays> | undefined;
  let free: ReadonlySet<number> | undefined;
  const chains: Map<number, readonly number[]> = new Map();
  const moves: Map<number, ReadonlySet<number>> = new Map();
  const chainOf = (body: number): readonly number[] => {
    let chain: readonly number[] | undefined = chains.get(body);
    if (chain === undefined) {
      free ??= new Set(open.flatMap((one) => unknownNumbers(roots, one)));
      const movable = free;
      const walked = walkUp(staging, roots, holders, { body, link: holders[body]!.link });
      chains.set(body, chain = [...walked.unknowns].filter((one) => movable.has(one)));
    }
    return chain;
  };
  const walk = (statement: number) => {
    const resolved = staging.statements[statement]!;
    const atoms = listAtoms(resolved);
    wished ??= prepareWishes(staging);
    ways ??= prepareWays(staging, roots, holders);
    return { resolved, atoms, ...ways(readSources(staging, roots, resolved, atoms, wished)) };
  };
  const movedBy = (statement: number): ReadonlySet<number> => {
    let may: ReadonlySet<number> | undefined = moves.get(statement);
    if (may === undefined) {
      const source = walk(statement);
      moves.set(statement, may = limitUnknowns(staging, roots, source.resolved, source.atoms, source.may));
    }
    return may;
  };
  return {
    reads: (statement) => walk(statement).reads,
    moves: (body) => chainOf(body).length !== 0,
    takesAlong: (statement, body) => {
      const chain: readonly number[] = chainOf(body);
      if (chain.length === 0) return false;
      const may: ReadonlySet<number> = movedBy(statement);
      return chain.some((one) => may.has(one));
    },
  };
}

/** A common mass reads every movable holder. A goal may permit only some of them. */
interface ICarriedMoves {
  readonly reads: (statement: number) => ReadonlySet<number>;
  readonly moves: (body: number) => boolean;
  readonly takesAlong: (statement: number, body: number) => boolean;
}
