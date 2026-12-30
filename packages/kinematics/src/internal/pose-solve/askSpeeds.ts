import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieResolvedStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import { walkBounds } from "../motion-measuring/walkBounds";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import { askRange } from "../statement-measuring/askRange";
import type { askStatement } from "../statement-measuring/askStatement";
import { orderBounds } from "../statement-measuring/orderBounds";
import type { IPoseProblem } from "./IPoseProblem";
import { readFrames } from "./readFrames";

const NOTHING: IAskedRange = { least: 0, most: 0, leastRate: 0, mostRate: 0 };

/**
 * Find the speeds that the statements of a part want at this second.
 *
 * They ask nothing of the pose. A speed of a frame is seen from the frame in which it is
 * stated and in its axes. The rate of a measure and that of a coordinate are one number.
 *
 * @param begin Number of the first of them in the ground. The others follow downwards.
 */
export function askSpeeds(
  { staging, seconds, second, side }: AutoMovieKinematicsPoseSolve.IProps,
  statements: readonly number[],
  begin: number,
  findings: StagedFinding[],
  plans?: askStatement.IPlans,
): readonly IPoseProblem.ISpeed[] {
  const { tolerance } = staging.staging;
  const found: IPoseProblem.ISpeed[] = [];
  for (const number of statements) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
    const { statement, frames, coordinates } = resolved;
    if (statement.type === "goal" && statement.aim.type === "frame") {
      const { velocity, speedTolerance, turnTolerance } = statement.aim;
      const vectors: readonly (readonly [IAutoMovieVector3 | undefined, number | undefined, AutoMovieStagingUnit, string])[] = [
        [velocity?.linear, speedTolerance, "m/s", "velocity.linear"],
        [velocity?.angular, turnTolerance, "deg/s", "velocity.angular"],
      ];
      for (const [wanted, own, unit, part] of vectors) {
        if (wanted === undefined || own === undefined) continue;
        found.push({
          number: begin - found.length,
          statement: number,
          wished: true,
          part,
          unit,
          tolerance: own,
          ask: readFrames(frames[0]!, frames[1]!),
          rows: AutoMovieGeometryVector3.toTuple(wanted).map(
            (value: number, axis: number) => ({
              row: axis + (unit === "m/s" ? 0 : 3),
              least: value,
              most: value,
            }),
          ),
        });
      }
    }
    if (statement.type === "goal" && statement.aim.type === "measure") {
      const { readers, aim } = plans?.measures.get(number) ?? resolveMeasures(resolved, seconds);
      const reader = readers[0]!;
      if (reader.type !== "rate") continue;
      const { of } = reader;
      if (
        of.type !== "distance" &&
        of.type !== "angle" &&
        of.type !== "coordinate"
      )
        continue;
      const unit: AutoMovieStagingUnit = of.type === "coordinate"
        ? staging.bodies[of.use.body]!.rig.coordinates[of.use.coordinates[0]!]!.unit
        : of.type === "angle"
          ? "deg"
          : "m";
      const own: number = aim!.tolerance ??
        (unit === "deg" ? tolerance.angle : tolerance.distance);
      const { least, most } = orderBounds(
        askRange(aim!, second, side),
        own,
        number,
        findings,
      );
      found.push({
        number: begin - found.length,
        statement: number,
        wished: true,
        part: null,
        unit: unit === "deg" ? "deg/s" : "m/s",
        rows: [{ row: 0, least, most }],
        tolerance: own,
        ask: { type: "measure", reader: of, asked: NOTHING, tolerance: 1 },
      });
    }
    if (statement.type === "path" && statement.course.type === "rate") {
      let bounds = plans?.rates.get(number);
      if (!bounds) {
        const walk = new StatementWalk(resolved);
        walk.window();
        bounds = walkBounds(walk, seconds, { least: statement.course.rate });
        plans?.rates.set(number, bounds);
      }
      const { least } = askRange(bounds, second, side);
      const use = coordinates[0]!;
      const { rig } = staging.bodies[use.body]!;
      const { unit } = rig.coordinates[use.coordinates[0]!]!;
      const own = { ...tolerance, ...statement.tolerance };
      found.push({
        number: begin - found.length,
        statement: number,
        wished: true,
        part: nameCoordinate(rig, use.coordinates[0]!),
        unit: unit === "deg" ? "deg/s" : "m/s",
        rows: [{ row: 0, least, most: least }],
        tolerance: unit === "deg" ? own.angle : own.distance,
        ask: {
          type: "measure",
          reader: { type: "coordinate", use },
          asked: NOTHING,
          tolerance: 1,
        },
      });
    }
  }
  return found;
}
