import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import { layAdded } from "../frame-adding/layAdded";
import { layRates } from "../joint-keeping/layRates";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { overlayAdded } from "../leg-solving/overlayAdded";
import { valueOrBefore } from "../leg-solving/valueOrBefore";
import { sameInput } from "../span-recalling/sameInput";
import type { ICarriedBases } from "./ICarriedBases";
import { prepareCarriage } from "./prepareCarriage";

/**
 * Lay what is stated for each body and what is added to it, before any root is carried.
 *
 * A base whose root lies on a way of its body is laid over that way, so the way is found before it.
 * Where a way is stated beside a body that has a base itself, that one is laid first. So the bases
 * are laid again with better ways, as often as such bodies lead one another. What runs at a rate goes
 * over the bases, because it begins where they have led.
 *
 * A rate that cannot be laid is told and left out, and everything else is laid without it.
 */
export function layStated(timed: ITimed): Pick<IMovement, "stated" | "added"> {
  const { id } = timed.staging.staging;
  const carry = prepareCarriage(timed);
  let ways: IAutoMovieStagingResult<ICarriedBases, ICarriedBases> = carry();
  // The ways to come hang on the seconds alone, so their number is known from the first answer on.
  const { rounds } = ways.value;
  for (let round: number = 0; round < rounds; ++round) {
    const below: Pick<IMovement, "stated" | "added"> = layOver(
      timed,
      `${id}/carried/${round}`,
      ways.value.carried,
      null,
    );
    const previous = ways.value.carried;
    ways = carry(overlayAdded(below.stated, below.added));
    // Further rounds have exactly the same inputs at a fixed point.
    if (round + 1 < rounds && sameInput(previous, ways.value.carried)) break;
  }
  // What an earlier answer has missed may be there in the last one.
  findingsOf(ways).forEach((finding) => timed.passes.tell(finding));
  return layOver(
    timed,
    id,
    ways.value.carried,
    (finding) => timed.passes.tell(finding),
  );
}

/**
 * Lay the bases over the ways of their roots, then what runs at a rate, and find what is added.
 *
 * @param tell Is given what the bases miss, or `null` when a later answer tells it.
 */
function layOver(
  timed: ITimed,
  unit: string,
  carried: readonly IAutoMovieResolvedPieces[],
  tell: ((finding: IPasses.IFinding) => void) | null,
): Pick<IMovement, "stated" | "added"> {
  const { passes, staging, schedule, tracks } = timed;
  const based = passes.layBase(unit, { staging, schedule, carried, tracks });
  if (tell)
    findingsOf(locateFindings(staging, staging.statements, based)).forEach(tell);
  const stated: IAutoMovieResolvedPieces[] = [];
  for (const entry of based.value) {
    let own: IAutoMovieResolvedPieces = entry;
    for (
      const coordinate of
      new Set(
        timed.rates.filter(({ body }) => body === entry.body).map(
          (one) => one.coordinate,
        ),
      )
    )
      own = valueOrBefore(
        { tell: tell ?? (() => undefined) },
        ["bodies", entry.body],
        layRates(timed, own, coordinate, -Infinity, tell),
        own,
      );
    stated.push(own);
  }
  return { stated, added: layAdded(timed, stated, null) };
}
