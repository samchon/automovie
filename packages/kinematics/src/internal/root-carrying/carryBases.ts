import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { wayBelowBases } from "../way-playing/wayBelowBases";
import { waysOfRoot } from "../way-playing/waysOfRoot";
import type { ICarriedBases } from "./ICarriedBases";
import { basesOfRoot } from "./basesOfRoot";
import { rootSections } from "./rootSections";
import { roundsOfBases } from "./roundsOfBases";

/**
 * Find the ways that the bases of roots need before they can be laid.
 *
 * These are the way of each root on which its own bases lie, and the movement of each body in
 * whose frame a base states another root, where a way or a holder alone leads that body. A root
 * with bases and without any way is stated in the world and needs none.
 *
 * A way may itself be stated beside a body that bases move. It is known only when these are laid,
 * so the answer says how often to ask again. A way that cannot be found is left out with what is
 * wrong with it, and its base is then laid in the world.
 *
 * @param laid What was laid last, one entry for each body over its whole time, with additions and
 *   with its root in the world. Empty at first.
 */
export function carryBases(
  timed: ITimed,
  laid: readonly IAutoMovieResolvedPieces[] = [],
): IAutoMovieStagingResult<ICarriedBases, ICarriedBases> {
  const { staging } = timed;
  const bases: readonly ReturnType<typeof basesOfRoot>[] = staging.bodies.map(
    (_, body) => basesOfRoot(staging, body),
  );
  if (!bases.some(({ any }) => any))
    return { success: true, value: { carried: [], rounds: 0 } };

  const read: ReadonlySet<number> = new Set(
    bases.flatMap(({ beside }) => [...beside]),
  );
  // A body that rests in the world stands where it begins, which its bases find by themselves.
  const led: ReadonlySet<number> = new Set(
    rootSections(timed, false).flatMap(
      ({ body, holder, by }) => (holder !== -1 || by !== "rest" ? [body] : []),
    ),
  );
  const wanted: readonly number[] = [...staging.bodies.keys()].filter((body) =>
    bases[body]!.any
      ? waysOfRoot(timed, body).length > 0
      : read.has(body) && led.has(body),
  );
  const carried: IAutoMovieResolvedPieces[] = [];
  const findings: IPasses.IFinding[] = [];
  for (const body of wanted) {
    const way: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = wayBelowBases(
      timed,
      body,
      laid,
    );
    findings.push(...findingsOf(way));
    if (way.success) carried.push(way.value);
  }
  return answerWith(
    { carried, rounds: roundsOfBases(timed, wanted) },
    findings,
  );
}
