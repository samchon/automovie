import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { AutoMovieStagingUnit } from "@automovie/interface";

import { coordinateAllowance } from "../least-work/coordinateAllowance";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { sumTolerance } from "../least-work/sumTolerance";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { tieStretches } from "../motion-measuring/tieStretches";
import type { IAskedLimit } from "./IAskedLimit";
import { askLimit } from "./askLimit";
import { askWithin } from "./askWithin";
import { loopLimits } from "./loopLimits";
import { sourceLaw } from "./sourceLaw";
import { sourceRows } from "./sourceRows";
import { sourceSum } from "./sourceSum";

/**
 * What the couplings of a rig hold together.
 *
 * The difference to a sum of the coordinates themselves or to a table of one round is a cubic
 * between two knots and two rows, so its extremes are exact. That to any other law is bounded over
 * short spans.
 *
 * What binds for a while or one way is asked only while it binds, with the bounds that it has then.
 * A closed loop that lets go is asked until the second at which it does.
 */
export function couplingLimits(
  context: IMeasureContext,
  number: number,
): readonly IAskedLimit[] {
  const { staging } = context;
  const { rig } = staging.bodies[number]!;
  if (rig.couplings.length === 0) return [];
  const stretches: readonly ITieStretch[] = tieStretches(context, number);
  const near = (coordinate: number): number => coordinateTolerance(
    rig,
    coordinate,
    staging.staging.tolerance,
  );
  const past = (coordinate: number): number => coordinateAllowance(
    rig,
    coordinate,
    staging.staging.tolerance,
  );
  const released = (coupling: number): number =>
    context.motion.bodies[number]!.opened?.find((one) => one.coupling === coupling)?.second ??
      Infinity;
  const unitOf = (coordinate: number): AutoMovieStagingUnit => rig.coordinates[coordinate]!.unit;
  return rig.couplings.flatMap((stated, index) => {
    const part: string = rig.rig.couplings![index]!.id;
    const asked: IAskedLimit[] = [];
    let last: ITieStretch | null = null;
    let from: number = -Infinity;
    const open: number = released(index);
    for (const [at, stretch] of stretches.entries()) {
      const next: ITieStretch | undefined = stretches[at + 1];
      last ??= stretch;
      if (next && sameState(stretch.states[index]!, next.states[index]!))
        continue;
      const till: number = next ? next.interval.start : Infinity;
      const during: readonly IAskedLimit[] = limitsOf(part, FIELDS[stated.type], last.rig.couplings[index]!);
      const without = [
        ...(from > -Infinity ? [{ start: -Infinity, end: from }] : []),
        ...(till < Infinity ? [{ start: till, end: Infinity }] : []),
        ...(open < Infinity ? [{ start: open, end: Infinity }] : []),
      ];
      asked.push(...during.map((one) => ({ ...one, without })));
      [last, from] = [null, till];
    }
    return asked;
  });

  /** What one law asks while its state does not change. */
  function limitsOf(
    part: string,
    field: string,
    coupling: AutoMovieGeometryRigRoomOperations.RigCoupling,
  ): readonly IAskedLimit[] {
    switch (coupling.type) {
      case "sum": {
        const { coordinates, least, most, tables, times } = coupling;
        const own: number = sumTolerance(
          coupling,
          least === most ? near : past,
        );
        const isPlain: boolean = tables === undefined && times === undefined;
        const sides: readonly (readonly [limit: number, least: number, most: number])[] =
          least === most
            ? [[most, least, most]]
            : [
                [least, least, Infinity],
                [most, -Infinity, most],
              ];
        return sides
          .filter(([limit]) => Math.abs(limit) < Infinity)
          .map(([limit, low, high]) =>
            askLimit(part, field, limit, unitOf(coordinates[0]!), (interval) => [
              askWithin(
                isPlain
                  ? sourceSum(context, number, coupling, interval)
                  : sourceLaw(context, number, unitOf(coordinates[0]!), AutoMovieGeometryRigRoomOperations.coordinatesOf(coupling), {
                      valueOf: (values) => AutoMovieGeometryRigRoomOperations.sumOf(coupling, values).value,
                      boundsOf: (from, to) => AutoMovieGeometryRigRoomOperations.boundSum(coupling, (one) => ({ least: from[one]!, most: to[one]! })),
                    }, interval),
                low,
                high,
                own,
              ),
            ]));
      }
      case "table":
      case "rod":
      case "swing": {
        const { follower } = coupling;
        return [
          askLimit(part, field, 0, unitOf(follower), (interval) => [
            askWithin(
              coupling.type === "table" && !coupling.repeats
                ? sourceRows(context, number, follower, coupling.leader, coupling.rows, 2, 1, interval)
                : sourceLaw(context, number, unitOf(follower), [follower, ...AutoMovieGeometryRigRoomOperations.leadersOf(coupling, follower)], {
                    valueOf: (values) => values[follower]! - AutoMovieGeometryRigRoomOperations.followerOf(rig, coupling, follower, values)!.value,
                    boundsOf: (from, to) => {
                      const { least, most } = AutoMovieGeometryRigRoomOperations.boundsOf(rig, coupling, follower, from, to)!;
                      return { least: from[follower]! - most, most: to[follower]! - least };
                    },
                  }, interval),
              0,
              0,
              near(follower),
            ),
          ]),
        ];
      }
      case "loop":
        return loopLimits(context, number, part, coupling);
      case "latch":
        // Its short form is written out where the states of the ties are read.
        return [];
    }
  }
}

/** The field of a coupling that states what it asks. */
const FIELDS: Readonly<Record<AutoMovieGeometryRigRoomOperations.RigCoupling["type"], string>> = {
  sum: "range",
  table: "rows",
  rod: "rod",
  swing: "rows",
  loop: "hold",
  latch: "free",
};

function sameState(one: AutoMovieGeometryRigRoomOperations.ITieState, other: AutoMovieGeometryRigRoomOperations.ITieState): boolean {
  return (
    one.engaged === other.engaged &&
    one.at === other.at &&
    one.caught === other.caught
  );
}

type ITieStretch = ReturnType<typeof tieStretches>[number];
