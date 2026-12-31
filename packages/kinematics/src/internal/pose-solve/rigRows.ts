import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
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
import { RIG_SHARE } from "./RIG_SHARE";
import { coupledFollowers } from "./coupledFollowers";
import { coverRow } from "./coverRow";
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
  const own = (unit: AutoMovieStagingUnit): number => RIG_SHARE *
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
    /**
     * One number of the coordinates with its bounds, less `value`.
     *
     * @param termsOf Its slopes, at a corner those of the side to which a step goes.
     */
    const add = (
      part: string,
      field: string,
      unit: AutoMovieStagingUnit,
      { value, lower, upper, limit }: Pick<IPoseRow, "value" | "lower" | "upper"> & { readonly limit: number },
      termsOf: (step: ArrayLike<number> | null) => readonly IFollower.ISlope[],
      corner: boolean,
    ): void => {
      const tol: number = own(unit);
      const invTol: number = 1 / tol;
      const changeOf = (terms: readonly IFollower.ISlope[]): Float64Array => {
        const row: Float64Array = new Float64Array(freedoms.length);
        for (const { leader, slope } of terms) {
          const unknown: number = columns[leader]!;
          if (unknown >= 0)
            row[unknown] = row[unknown]! + slope * freedoms[unknown]!.scale * invTol;
        }
        return row;
      };
      const terms = termsOf(null);
      const change: Float64Array = changeOf(terms);
      const drift: number | null = terms.every(({ leader }) => columns[leader]! >= 0)
        ? 0
        : rates && termsOf(rates).reduce((
          sum: number,
          { leader, slope },
        ): number =>
          columns[leader]! < 0 ? sum + slope * rates[leader]! * invTol : sum, 0);
      rows.push({
        ...plain,
        tolerance: tol,
        unit,
        value,
        lower: lower * invTol,
        upper: upper * invTol,
        change,
        ...(corner && { corner: {
          body: body.body,
          columns: terms.map(({ leader }) => columns[leader]!).filter((
            column,
          ) => column >= 0),
          tangent: (sense: Float64Array, left: boolean) => {
            // Choose the side in the direction away from the knot. A rate
            // itself is always measured in the direction of increasing time.
            const step = Float64Array.from(columns, (unknown, coordinate) => {
              const speed = unknown < 0 ? (rates?.[coordinate] ?? 0) : sense[unknown]! * freedoms[unknown]!.scale;
              return left ? -speed : speed;
            });
            const slopes = termsOf(step);
            return {
              change: changeOf(slopes),
              drift: slopes.reduce((sum, { leader, slope }) =>
                columns[leader]! < 0 ? sum + slope * rates![leader]! * invTol : sum, 0),
            };
          },
        } }),
        along: corner
          ? (step: Float64Array): Float64Array | null => {
              const wanted: Float64Array = Float64Array.from(
                columns,
                (unknown: number): number => (unknown < 0
                  ? 0
                  : step[unknown]! * freedoms[unknown]!.scale),
              );
              const other: Float64Array = changeOf(termsOf(wanted));
              return other.every(
                (one: number, unknown: number): boolean => one === change[unknown],
              )
                ? null
                : other;
            }
          : null,
        drift,
        limit: {
          type: "limit",
          body: id,
          part,
          field,
          limit: { value: limit, unit },
        },
      });
    };
    for (
      const { follower, value, slopes, part, corner } of
      [...coupledFollowers(body, values), ...sharedFollowers(body, values)]
    ) {
      const off: number = value - values[follower]!;
      // The follower less what its leaders make of it.
      add(part, "rows", rig.coordinates[follower]!.unit, { value: values[follower]!, lower: off, upper: off, limit: value }, (
        step,
      ) => [
        { leader: follower, slope: 1 },
        ...slopes(step).map(({ leader, slope }): IFollower.ISlope => ({ leader, slope: -slope })),
      ], corner);
    }

    for (const [index, coupling] of rig.couplings.entries()) {
      if (
        coupling.type !== "sum" ||
        !AutoMovieGeometryRigRoomOperations.coordinatesOf(coupling).some((one) => columns[one]! >= 0)
      )
        continue;
      const { coordinates, least, most } = coupling;
      const { value, slopes }: AutoMovieGeometryRigRoomOperations.IRigFollow = AutoMovieGeometryRigRoomOperations.sumOf(coupling, values);
      add(
        rig.rig.couplings![index]!.id,
        "range",
        rig.coordinates[coordinates[0]!]!.unit,
        {
          value,
          lower: least - value,
          upper: most - value,
          limit: value - least <= most - value ? least : most,
        },
        (step) =>
          slopes.map(
            ({ leader, falling, growing }): IFollower.ISlope => ({
              leader,
              slope: step !== null && step[leader]! > 0 ? growing : falling,
            }),
          ),
        slopes.some(({ falling, growing }) => falling !== growing),
      );
    }
  }

  for (const { number, body, part, ask, outline, cover } of joints) {
    const { id } = staging.bodies[bodies[body]!.body]!;
    const add = (row: IComparedRow, field: string): void => {
      const bound: number = row.value - row.asked.least <= row.asked.most - row.value
        ? row.asked.least
        : row.asked.most;
      rows.push(
        poseRow(freedoms, row, {
          statement: -1,
          ask,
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
    if (cover) {
      const row = coverRow(scene, ask, cover, findings);
      if (row) add(row, "on");
      continue;
    }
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
