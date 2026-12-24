import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IComparison } from "../statement-measuring/IComparison";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { measureHold } from "../statement-measuring/measureHold";
import { relateHold } from "../statement-measuring/relateHold";
import type { IFollower } from "./IFollower";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { coupledFollowers } from "./coupledFollowers";
import { nearestEdge } from "./nearestEdge";
import { poseRow } from "./poseRow";
import { sharedFollowers } from "./sharedFollowers";

/**
 * The rows that the rigs keep in every pose: coordinates that follow others, sums of
 * coordinates, closed loops and surfaces that lie on each other.
 */
export function rigRows(
  { bodies, freedoms, joints, props }: IPoseProblem,
  scene: IMeasuringScene,
  pose: IAutoMovieResolvedPose,
  findings: StagedFinding[],
): readonly IPoseRow[] {
  const { staging } = props;
  const { tolerance } = staging.staging;
  const rows: IPoseRow[] = [];
  const own = (unit: AutoMovieStagingUnit): number => KEPT *
    (unit === "m" ? tolerance.distance : tolerance.angle);
  const plain: Omit<IPoseRow, "tolerance" | "unit" | "limit" | "value" | "lower" | "upper" | "change"> = {
    statement: -1,
    pair: -1,
    part: null,
    weight: 1,
    along: null,
    rate: 0,
    drift: 0,
  };
  for (const body of bodies) {
    const { rig, columns } = body;
    const { id } = staging.bodies[body.body]!;
    const { values, rates } = pose.bodies.find(
      (one) => one.body === body.body,
    )!;
    for (
      const { follower, value, slopes, part } of
      [...coupledFollowers(body, values), ...sharedFollowers(body, values)]
    ) {
      const { unit } = rig.coordinates[follower]!;
      /** The follower less what its leaders make of it. */
      const termsOf = (
        step: ArrayLike<number> | null,
      ): readonly IFollower.ISlope[] =>
        [
          { leader: follower, slope: 1 },
          ...slopes(step).map(({ leader, slope }): IFollower.ISlope => ({ leader, slope: -slope })),
        ];
      const changeOf = (step: ArrayLike<number> | null): Float64Array => {
        const row: Float64Array = new Float64Array(freedoms.length);
        for (const { leader, slope } of termsOf(step)) {
          const unknown: number = columns[leader]!;
          if (unknown >= 0)
            row[unknown] = row[unknown]! + (slope *
            freedoms[unknown]!.scale) / own(unit);
        }
        return row;
      };
      const change: Float64Array = changeOf(null);
      const known: readonly IFollower.ISlope[] = rates === undefined
        ? []
        : termsOf(rates).filter(({ leader }): boolean => columns[leader]! < 0);
      const off: number = (value - values[follower]!) / own(unit);
      rows.push({
        ...plain,
        tolerance: own(unit),
        unit,
        value: values[follower]!,
        lower: off,
        upper: off,
        change,
        along: (step: Float64Array): Float64Array | null => {
          const wanted: Float64Array = Float64Array.from(
            columns,
            (unknown: number): number => (unknown < 0
              ? 0
              : step[unknown]! * freedoms[unknown]!.scale),
          );
          const other: Float64Array = changeOf(wanted);
          return other.every(
            (one: number, unknown: number): boolean => one === change[unknown],
          )
            ? null
            : other;
        },
        drift: termsOf(null).every(
          ({ leader }): boolean => columns[leader]! >= 0,
        )
          ? 0
          : rates && known.reduce((sum: number, { leader, slope }): number => sum + (slope * rates[leader]!) / own(unit), 0),
        limit: {
          type: "limit",
          body: id,
          part,
          field: "rows",
          limit: { value, unit },
        },
      });
    }

    for (const [index, coupling] of rig.couplings.entries()) {
      if (
        coupling.type !== "sum" ||
        !coupling.coordinates.some((
        one: number,
      ): boolean => columns[one]! >= 0)
      )
        continue;
      const { coordinates, factors, least, most } = coupling;
      const { unit } = rig.coordinates[coordinates[0]!]!;
      const change: Float64Array = new Float64Array(freedoms.length);
      let [value, drift]: [number, number] = [0, 0];
      coordinates.forEach((coordinate: number, term: number): void => {
        const unknown: number = columns[coordinate]!;
        value += factors[term]! * values[coordinate]!;
        if (unknown >= 0)
          change[unknown] = change[unknown]! + (factors[term]! * freedoms[unknown]!.scale) / own(unit);
        else if (rates)
          drift += (factors[term]! * rates[coordinate]!) / own(unit);
      });
      const nearest: number = value - least <= most - value ? least : most;
      rows.push({
        ...plain,
        tolerance: own(unit),
        unit,
        value,
        lower: (least - value) / own(unit),
        upper: (most - value) / own(unit),
        change,
        drift: rates && drift,
        limit: {
          type: "limit",
          body: id,
          part: rig.rig.couplings![index]!.id,
          field: "range",
          limit: { value: nearest, unit },
        },
      });
    }
  }

  for (const { number, body, part, ask, outline } of joints) {
    const { id } = staging.bodies[bodies[body]!.body]!;
    const add = (row: IComparedRow, field: string): void => {
      const bound: number = row.value - row.asked.least <= row.asked.most - row.value
        ? row.asked.least
        : row.asked.most;
      rows.push(
        poseRow(freedoms, row, {
          statement: -1,
          limit: {
            type: "limit",
            body: id,
            part,
            field,
            limit: { value: bound, unit: row.unit },
          },
        }),
      );
    };
    measureHold(scene, ask, number, findings).forEach((row) =>
      add(row, outline === null ? "hold" : "on"),
    );
    if (outline === null) continue;

    // A corner stays on the inner side of the edge of the outline that is nearest to it.
    const seen: IComparison | null = takeStaged(
      relateHold(scene, ask, null),
      findings,
    );
    if (seen === null) continue;
    const { value, change, drifts } = seen;
    const inside = nearestEdge(outline, value[0]!, value[2]!);
    const [first, second] = inside.change;
    add(
      {
        part: null,
        pair: -1,
        value: inside.value,
        unit: "m",
        asked: { least: 0, most: Infinity, leastRate: 0, mostRate: 0 },
        tolerance: ask.tolerance.distance,
        drifts,
        change: change[0]!.map(
          (one: number, column: number): number => first * one + second * change[2]![column]!,
        ),
      },
      "on",
    );
  }
  return rows;
}

/** What a rig keeps between its own values is kept to this part of the tolerances. */
const KEPT: number = 0.1;
