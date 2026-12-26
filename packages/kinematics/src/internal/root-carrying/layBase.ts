import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { layRolling } from "../contact-resting/layRolling";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import { layAdded } from "../frame-adding/layAdded";
import { keepLocks } from "../joint-keeping/keepLocks";
import { layRates } from "../joint-keeping/layRates";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { overlayAdded } from "../leg-solving/overlayAdded";
import { valueOrBefore } from "../leg-solving/valueOrBefore";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import { standParted } from "../piece-joining/standParted";
import type { ICarriedBases } from "./ICarriedBases";
import { carryBases } from "./carryBases";
import { carryRoots } from "./carryRoots";

/**
 * Lay what is stated: bases, ways, and the places of what rests or is held.
 *
 * A base whose root lies on a way of its body is laid over that way, so the way is found before it.
 * Where a way is stated beside a body that has a base itself, that one is laid first. So the bases
 * are laid again with better ways, as often as such bodies lead one another. What runs at a rate goes
 * over the bases, because it begins where they have led. What is locked stands before anything hangs
 * on it.
 *
 * A rate, a lock or a rolling part that cannot be laid is told and left out, and everything else is laid
 * without it. Only roots without any place leave no movement.
 */
export function layBase(timed: ITimed): IAutoMovieStagingResult<ILaidBase> {
  const { id } = timed.staging.staging;
  let ways: IAutoMovieStagingResult<ICarriedBases, ICarriedBases> = carryBases(
    timed,
  );
  // The ways to come hang on the seconds alone, so their number is known from the first answer on.
  const { rounds } = ways.value;
  for (let round: number = 0; round < rounds; ++round) {
    const below: IStatedLayer = layStated(
      timed,
      `${id}/carried/${round}`,
      ways.value.carried,
      null,
    );
    ways = carryBases(timed, overlayAdded(below.stated, below.added));
  }
  // What an earlier answer has missed may be there in the last one.
  findingsOf(ways).forEach((finding) => timed.passes.tell(finding));
  const { stated, added }: IStatedLayer = layStated(
    timed,
    id,
    ways.value.carried,
    (finding) => timed.passes.tell(finding),
  );
  const whole: readonly IAutoMovieResolvedPieces[] = overlayAdded(
    stated,
    added,
  );
  const carried: IAutoMovieStagingResult<IMadeMovement.ICarried> = carryRoots(
    timed,
    standParted(
      timed.staging,
      valueOrBefore(timed.passes, [], keepLocks(timed, whole), whole),
    ),
    [],
  );
  if (!carried.success) return carried;
  const rolled = valueOrBefore<
    Pick<IMadeMovement.IRolled, "pieces" | "findings">
  >(
    timed.passes,
    [],
    layRolling(timed, carried.value.pieces, timed.rolling),
    { pieces: carried.value.pieces, findings: [] },
  );
  return {
    success: true,
    value: {
      stated,
      added,
      raised: [],
      moved: [],
      taken: [],
      runs: [],
      outside: EMPTY_OUTSIDE,
      pieces: rolled.pieces,
      slips: rolled.findings,
    },
  };
}

/** The movement before anything is led to a target or solved. */
type ILaidBase = Pick<IMovement, "stated" | "added" | "raised" | "moved" | "taken" | "runs" | "outside" | "pieces" | "slips">;

/** What is stated for each body, and what is added to it. */
type IStatedLayer = Pick<IMovement, "stated" | "added">;

/**
 * Lay the bases over the ways of their roots, then what runs at a rate, and find what is added.
 *
 * @param tell Is given what the bases miss, or `null` when a later answer tells it.
 */
function layStated(
  timed: ITimed,
  unit: string,
  carried: readonly IAutoMovieResolvedPieces[],
  tell: ((finding: IPasses.IFinding) => void) | null,
): IStatedLayer {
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
