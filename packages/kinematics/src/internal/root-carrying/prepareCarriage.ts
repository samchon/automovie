import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import { bodiesBelow } from "../frame-owners/bodiesBelow";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { sameInput } from "../span-recalling/sameInput";
import { wayBelowBases } from "../way-playing/wayBelowBases";
import { waysOfRoot } from "../way-playing/waysOfRoot";
import type { ICarriedBases } from "./ICarriedBases";
import { basesOfRoot } from "./basesOfRoot";
import { rootSections } from "./rootSections";
import { roundsOfBases } from "./roundsOfBases";

/** Prepare the reference chains once. Only a change below a way can move it in a later round. */
export function prepareCarriage(
  timed: ITimed,
): (
  laid?: readonly IAutoMovieResolvedPieces[],
) => IAutoMovieStagingResult<ICarriedBases, ICarriedBases> {
  const { staging, demand } = timed;
  const bases: readonly ReturnType<typeof basesOfRoot>[] = staging.bodies.map(
    (_, body) => basesOfRoot(staging, body),
  );
  if (!bases.some(({ any }) => any))
    return () => ({ success: true, value: { carried: [], rounds: 0 } });

  const neededRoots: ReadonlySet<number> | null = (() => {
    if (demand === undefined) return null;
    const needed: Set<number> = new Set();
    const stack: number[] = [];
    for (const { unknown } of demand.unknowns) {
      if (unknown.root && !needed.has(unknown.body)) {
        needed.add(unknown.body);
        stack.push(unknown.body);
      }
    }
    while (stack.length > 0) {
      const body: number = stack.pop()!;
      for (const other of bases[body]!.beside) {
        if (!needed.has(other)) {
          needed.add(other);
          stack.push(other);
        }
      }
      for (const parent of bodiesBelow(timed, body)) {
        if (!needed.has(parent)) {
          needed.add(parent);
          stack.push(parent);
        }
      }
    }
    return needed;
  })();
  if (neededRoots !== null && neededRoots.size === 0)
    return () => ({ success: true, value: { carried: [], rounds: 0 } });

  const read: ReadonlySet<number> = new Set(
    bases.flatMap(({ beside }, body) =>
      neededRoots === null || neededRoots.has(body) ? [...beside] : [],
    ),
  );
  // A body that rests in the world stands where it begins, which its bases find by themselves.
  const led: ReadonlySet<number> = new Set(
    rootSections(timed, false).flatMap(
      ({ body, holder, by }) => (holder !== -1 || by !== "rest" ? [body] : []),
    ),
  );
  const wanted: readonly number[] = [...staging.bodies.keys()].filter((body) =>
    (neededRoots === null || neededRoots.has(body)) &&
    (bases[body]!.any
      ? waysOfRoot(timed, body).length > 0
      : read.has(body) && led.has(body)),
  );
  const rounds = roundsOfBases(timed, wanted);
  const below = new Map<number, ReadonlySet<number>>();
  const chains = wanted.map((body) => {
    const chain = new Set([body]);
    for (const one of chain) {
      let parents = below.get(one);
      if (!parents) below.set(one, (parents = bodiesBelow(timed, one)));
      for (const parent of parents) chain.add(parent);
    }
    return { body, chain };
  });
  let previous: ReadonlyMap<number, IAutoMovieResolvedPieces> | undefined;
  const clean = new Map<number, IAutoMovieResolvedPieces>();
  return (laid = []) => {
    const known = new Map(laid.map((one) => [one.body, one]));
    const changed = new Set<number>();
    const sameBodies = previous !== undefined && previous.size === known.size &&
      [...known.keys()].every((body) => previous!.has(body));
    if (!sameBodies) clean.clear();
    else for (const [body, piece] of known)
      if (!sameInput(previous!.get(body), piece)) changed.add(body);
    const carried: IAutoMovieResolvedPieces[] = [];
    const findings: IPasses.IFinding[] = [];
    for (const { body, chain } of chains) {
      const last = clean.get(body);
      if (
        last &&
        ![...changed].some((other) => other !== body && chain.has(other))
      ) {
        carried.push(last);
        continue;
      }
      clean.delete(body);
      let told = false;
      const own = {
        ...timed,
        passes: {
          ...timed.passes,
          tell: (...args: Parameters<IPasses["tell"]>) => {
            told = true;
            timed.passes.tell(...args);
          },
        },
      };
      const way = wayBelowBases(own, body, chain, known);
      findings.push(...findingsOf(way));
      if (way.success) {
        carried.push(way.value);
        if (!told && !way.warnings?.length) clean.set(body, way.value);
      }
    }
    previous = known;
    return answerWith({ carried, rounds }, findings);
  };
}
