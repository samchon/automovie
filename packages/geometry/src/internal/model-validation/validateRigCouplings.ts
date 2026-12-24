import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRig,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCouplingRod,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingSwing,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { findRigNumber } from "../rig-pose/findRigNumber";
import { tellRigCoordinate } from "./tellRigCoordinate";
import { validateRigRows } from "./validateRigRows";

/**
 * Check the couplings that a pose reads: the coordinates they name and their numbers.
 *
 * A pose leaves a coupling out that names something else, so nothing else would tell it. Loops and
 * latches are not read by a pose, and a motion checks them where it solves them.
 */
export function validateRigCouplings(
  { couplings = [], shares = [] }: IAutoMovieRig,
  coordinates: readonly IAutoMovieResolvedCoordinate[],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  shares.forEach(({ parts }, index): void =>
    parts.forEach(({ coordinate }, k): void => {
      validateCoordinate(coordinate, `${path}.shares[${index}].parts[${k}].coordinate`);
    }),
  );
  couplings.forEach((coupling, index): void => {
    const cp: string = `${path}.couplings[${index}]`;
    if (coupling.type === "loop" || coupling.type === "latch") return;
    if (coupling.type === "sum") {
      validateSum(coupling, cp);
      return;
    }
    const follower: number = validateCoordinate(coupling.follower, `${cp}.follower`);
    if (coupling.type === "swing") {
      validateSwing(coupling, follower, cp);
      return;
    }
    const leader: number = validateCoordinate(coupling.leader, `${cp}.leader`);
    if (leader >= 0 && leader === follower)
      collector.push("type", `${cp}.follower`, "a coordinate cannot follow itself", coupling.follower);
    if (coupling.type === "rod") validateRod(coupling, cp);
    else
      validateRigRows(coupling.rows.map((row) => row.leader), "leader", 2, `${cp}.rows`, collector);
  });

  function validateSum({ terms, range }: IAutoMovieRigCouplingSum, cp: string): void {
    if (terms.length === 0)
      collector.push("range", `${cp}.terms`, "a sum needs one term or more", terms);
    terms.forEach(({ coordinate, factor, table, times }, k): void => {
      const tp: string = `${cp}.terms[${k}]`;
      validateSummand(coordinate, `${tp}.coordinate`);
      if (times) validateSummand(times, `${tp}.times`);
      if (factor === 0) collector.push("range", `${tp}.factor`, "a factor must not be 0", factor);
      if (table)
        validateRigRows(table.rows.map(({ at }) => at), "at", 2, `${tp}.table.rows`, collector);
    });
    if (!(range.least <= range.most))
      collector.push(
        "range",
        `${cp}.range`,
        `the least sum must not exceed the greatest, but was [${range.least}, ${range.most}]`,
        range,
      );
  }

  function validateSwing(
    { ball, from, rows }: IAutoMovieRigCouplingSwing,
    follower: number,
    cp: string,
  ): void {
    if (!coordinates.some(({ of, motion }) => of === ball && motion === "swing-x"))
      collector.push("type", `${cp}.ball`, `"${ball}" is not a ball of this rig`, ball);
    else if (follower >= 0 && coordinates[follower]!.of === ball)
      collector.push("type", `${cp}.follower`, "the follower must be none of the ball's own coordinates", ball);
    if (V.dot(from, from) === 0)
      collector.push("range", `${cp}.from`, "an angle needs a direction to count from", from);
    validateRigRows(rows.map(({ angle }) => angle), "angle", 2, `${cp}.rows`, collector);
    rows.forEach(({ angle }, k): void => {
      if (!(angle >= 0 && angle <= 180))
        collector.push("range", `${cp}.rows[${k}].angle`, "an angle lies from 0 to 180 degrees", angle);
    });
  }

  function validateRod({ crank, rod, offset = 0 }: IAutoMovieRigCouplingRod, cp: string): void {
    if (!(crank > 0))
      collector.push("range", `${cp}.crank`, "a crank must be metres above zero", crank);
    if (!(rod > crank + Math.abs(offset)))
      collector.push("range", `${cp}.rod`, "a rod must be longer than the crank and the offset together", rod);
  }

  /** A sum also takes a share, for all of its parts. */
  function validateSummand(name: IAutoMovieRigCoordinate, at: string): void {
    if (!shares.some(({ id }) => id === name.of)) validateCoordinate(name, at);
  }

  function validateCoordinate(name: IAutoMovieRigCoordinate, at: string): number {
    const number: number = findRigNumber(coordinates, name);
    if (number < 0) tellRigCoordinate(name, at, collector);
    return number;
  }
}
