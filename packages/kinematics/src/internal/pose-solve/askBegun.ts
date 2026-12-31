import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { AskedDirection } from "../statement-measuring/AskedDirection";
import { askHold } from "../statement-measuring/askHold";
import { askSurfaces } from "../statement-measuring/askSurfaces";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Find how surfaces go on that begin to lie on each other at this second.
 *
 * Wherever they meet they have not slipped yet, so their slip asks nothing of the pose. But
 * from here on it stays at its value, so it asks something of the rates behind this second.
 * That is no wish of its own: whether the slip holds is read from the movement.
 *
 * @param begin Number of the first of them in the ground. The others follow downwards.
 */
export function askBegun(
  { staging, seconds, second, side }: AutoMovieKinematicsPoseSolve.IProps,
  statements: readonly number[],
  begin: number,
  findings: StagedFinding[],
  holds?: askHold.Plans,
): readonly IPoseProblem.ISpeed[] {
  const found: IPoseProblem.ISpeed[] = [];
  for (const number of side === "right" ? statements : []) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
    const { statement, frames, from, to } = resolved;
    if (
      statement.type !== "relation" ||
      statement.meet !== "surfaces" ||
      seconds[from] !== second ||
      seconds[to]! <= second
    )
      continue;
    // What is kept from this very second stands still like what is held.
    const slides: readonly AskedDirection[] = askHold(resolved, number, statement.hold ?? {}, seconds, second, side, findings, holds).map(
      (one, axis: number): AskedDirection => {
        if (axis !== 0 && axis !== 2) return FREE;
        if (statement.hold?.[AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES[axis]!]?.type === "kept")
          return { type: "range", least: 0, most: 0, leastRate: 0, mostRate: 0 };
        return one?.type === "range" && one.least === one.most ? one : FREE;
      },
    );
    const { surfaces, directions } = askSurfaces(
      staging,
      resolved,
      number,
      slides,
      null,
      findings,
    );
    const { tolerance } = staging.staging;
    directions.forEach((one, row: number): void => {
      if (one?.type !== "range") return;
      found.push({
        number: begin - found.length,
        statement: number,
        wished: false,
        part: AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES[row]!,
        unit: "m/s",
        tolerance: statement.tolerance?.distance ?? tolerance.distance,
        rows: [{ row, least: one.leastRate, most: one.leastRate }],
        ask: {
          type: "hold",
          a: frames[0]!,
          b: frames[1]!,
          surfaces,
          directions: slides.map(() => FREE),
          tolerance: { ...tolerance, ...statement.tolerance },
        },
      });
    });
  }
  return found;
}

const FREE: AskedDirection = null;
