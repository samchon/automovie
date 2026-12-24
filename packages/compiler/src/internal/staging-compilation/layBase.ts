import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { EMPTY_OUTSIDE } from "./EMPTY_OUTSIDE";
import type { ICarriedBases } from "./ICarriedBases";
import type { IMadeMovement } from "./IMadeMovement";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { carryBases } from "./carryBases";
import { carryRoots } from "./carryRoots";
import { findingsOf } from "./findingsOf";
import { keepLocks } from "./keepLocks";
import { layAdded } from "./layAdded";
import { layRates } from "./layRates";
import { layRolling } from "./layRolling";
import { locateFindings } from "./locateFindings";
import { overlayAdded } from "./overlayAdded";

/**
 * Lay what is stated: bases, ways, and the places of what rests or is held.
 *
 * A base whose root lies on a way of its body is laid over that way, so the way is found before it.
 * Where a way is stated beside a body that has a base itself, that one is laid first. So the bases
 * are laid again with better ways, as often as such bodies lead one another. What runs at a rate goes
 * over the bases, because it begins where they have led. What is locked stands before anything hangs
 * on it.
 */
export function layBase(timed: ITimed): IAutoMovieStagingResult<ILaidBase> {
  const { id } = timed.staging.staging;
  let ways: IAutoMovieStagingResult<ICarriedBases, ICarriedBases> = carryBases(
    timed,
  );
  // The ways to come hang on the seconds alone, so their number is known from the first answer on.
  const { rounds } = ways.value;
  for (let round: number = 0; round < rounds; ++round) {
    const below: IAutoMovieStagingResult<IStatedLayer> = layStated(
      timed,
      `${id}/carried/${round}`,
      ways.value.carried,
      null,
    );
    if (!below.success) return below;
    ways =
      carryBases(timed, overlayAdded(below.value.stated, below.value.added));
  }
  // What an earlier answer has missed may be there in the last one.
  findingsOf(ways).forEach((finding) => timed.passes.tell(finding));
  const laid: IAutoMovieStagingResult<IStatedLayer> = layStated(
    timed,
    id,
    ways.value.carried,
    (finding) => timed.passes.tell(finding),
  );
  if (!laid.success) return laid;
  const { stated, added } = laid.value;
  const stood: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = keepLocks(
    timed,
    overlayAdded(stated, added),
  );
  if (!stood.success) return stood;
  const carried: IAutoMovieStagingResult<IMadeMovement.ICarried> = carryRoots(
    timed,
    stood.value,
    [],
  );
  if (!carried.success) return carried;
  const rolled: ReturnType<typeof layRolling> = layRolling(
    timed,
    carried.value.pieces,
    timed.rolling,
  );
  if (!rolled.success) return rolled;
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
      pieces: rolled.value.pieces,
      slips: rolled.value.findings,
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
): IAutoMovieStagingResult<IStatedLayer> {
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
    ) {
      const laid: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = layRates(
        timed,
        own,
        coordinate,
        -Infinity,
      );
      if (!laid.success) return laid;
      own = laid.value;
    }
    stated.push(own);
  }
  return {
    success: true,
    value: { stated, added: layAdded(timed, stated, null) },
  };
}
