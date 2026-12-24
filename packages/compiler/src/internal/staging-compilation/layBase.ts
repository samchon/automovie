import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IAddedLayer } from "./IAddedLayer";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { carryRoots } from "./carryRoots";
import { keepLocks } from "./keepLocks";
import { layAdded } from "./layAdded";
import { layRates } from "./layRates";
import { layRolling } from "./layRolling";
import { locateFindings } from "./locateFindings";
import { locateStatement } from "./locateStatement";
import { overlayAdded } from "./overlayAdded";
import { stagingFinding } from "./stagingFinding";

/** The movement before anything is led to a target or solved. */
type ILaidBase = Pick<IMovement, "stated" | "added" | "raised" | "moved" | "taken" | "pieces" | "slips">;

/**
 * Lay what is stated: bases, ways, and the places of what rests or is held.
 *
 * A base whose root lies on a way of its body is laid over that way, so the way is found
 * before it. What runs at a rate goes over the bases, because it begins where they have led. What is locked
 * stands before anything hangs on it.
 */
export function layBase(timed: ITimed): IAutoMovieStagingResult<ILaidBase> {
  const { passes, staging, schedule } = timed;
  const both: ReadonlySet<number> = new Set(
    staging.statements.flatMap(({ statement, bodies }): readonly number[] =>
      statement.type === "base" && statement.root !== undefined && hasWay(timed, bodies[0]!) ? [bodies[0]!] : [],
    ),
  );
  let carried: readonly IAutoMovieResolvedPieces[] = [];
  if (both.size > 0) {
    const resting: readonly IAutoMovieResolvedPieces[] = [...both].map((body): IAutoMovieResolvedPieces => {
      const { rig, start, from, to } = staging.bodies[body]!;
      return {
        body,
        interval: { start: schedule.seconds[from]!, end: schedule.seconds[to]! },
        holder: -1,
        place: null,
        attitude: null,
        coordinates: rig.coordinates.map(() => null),
        still: start?.values ?? Float64Array.from(rig.coordinates, ({ rest }) => rest),
      };
    });
    const ways: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = carryRoots(timed, resting, [], both);
    if (!ways.success) return ways;
    carried = ways.value;
    for (const body of both)
      if (carried.filter((one) => one.body === body).length > 1)
        return {
          success: false,
          value: null,
          errors: staging.statements
            .filter(({ statement, bodies }) => statement.type === "base" && statement.root !== undefined && bodies[0] === body)
            .map(({ address }) =>
              stagingFinding({
                kind: "uncalculated",
                segments: locateStatement(staging.staging.statements, address),
                value: staging.bodies[body]!.id,
                expected: "A base over a way that nothing interrupts",
                reason: `${staging.bodies[body]!.id} passes from one holder to another while its base lies on a way, and the engine does not calculate that yet. The motion is played without this base.`,
                fix: "End the base where the holder changes.",
              }),
            ),
        };
  }
  const stated: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = locateFindings(
    staging,
    staging.statements,
    passes.layBase(staging.staging.id, { staging, schedule, carried }),
  );
  if (!stated.success) return stated;
  const ran: IAutoMovieResolvedPieces[] = [];
  for (const entry of stated.value) {
    let own: IAutoMovieResolvedPieces = entry;
    for (const coordinate of new Set(timed.rates.filter(({ body }) => body === entry.body).map((one) => one.coordinate))) {
      const laid: IAutoMovieStagingResult<IAutoMovieResolvedPieces> = layRates(timed, own, coordinate, -Infinity);
      if (!laid.success) return laid;
      own = laid.value;
    }
    ran.push(own);
  }
  const added: IAddedLayer = layAdded(timed, ran, null);
  const stood: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = keepLocks(timed, overlayAdded(ran, added));
  if (!stood.success) return stood;
  const pieces: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = carryRoots(timed, stood.value, []);
  if (!pieces.success) return pieces;
  const rolled: ReturnType<typeof layRolling> = layRolling(timed, pieces.value, timed.rolling);
  if (!rolled.success) return rolled;
  return {
    success: true,
    value: { stated: ran, added, raised: [], moved: [], taken: [], pieces: rolled.value.pieces, slips: rolled.value.findings },
  };
}

function hasWay({ ways }: ITimed, body: number): boolean {
  return ways.some(({ way: { frame } }) => frame.type === "fixed" && frame.body === body && frame.link === 0);
}
