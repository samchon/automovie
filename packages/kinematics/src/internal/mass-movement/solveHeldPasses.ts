import type { HeldCones } from "./HeldCones";
import type { IHeldControl } from "./IHeldControl";
import type { IHeldModel } from "./IHeldModel";
import type { IHeldSolution } from "./IHeldSolution";
import type { IMassProgram } from "./IMassProgram";
import type { IMassRow } from "./IMassRow";
import type { IMassSolution } from "./IMassSolution";
import { findWrenchPlane } from "./findWrenchPlane";
import { meetMassWishes } from "./meetMassWishes";
import { rankMassWishes } from "./rankMassWishes";
import { readHeldSum } from "./readHeldSum";
import { stateBearingRows } from "./stateBearingRows";
import { stateHeldControls } from "./stateHeldControls";

/** Passes after which the search ends without an answer. Trials took 6 at most. */
const PASSES: number = 40;

/** Part of the tolerance by which an answer may pass a plane, and by which it may still move. */
const PART: number = 1 / 100;

/** Part of its limit by which the force of a hold may pass it before a plane is laid. */
const LIMIT: number = 1e-3;

/**
 * Solve a joint movement in passes, each of which is one convex program.
 *
 * What the contacts can give enters as planes, and only where an answer passes them. Where
 * no known plane is passed, the nearest wrench that the contacts can give is sought, and
 * the plane between both joins. A product of two unknown numbers is taken around the last
 * answer. The search ends when nothing is passed and, where there are such products, the
 * answer has stopped to move.
 *
 * @param statics What does not hang on the contacts.
 * @param ranked Whether the wishes yield by their ranks, or all have to be met.
 * @param free Whether the moment about the upright line is left open.
 * @param last An answer to begin from, with its planes.
 * @param reach Metres by which the contacts may reach farther than they do, 0 where they bear.
 * @reference Kelley, The Cutting-Plane Method for Solving Convex Programs, Journal of the
 *   Society for Industrial and Applied Mathematics 8(4), 1960: planes are added where an
 *   answer passes a convex set.
 */
export function solveHeldPasses(
  model: IHeldModel,
  statics: Omit<IMassProgram, "units">,
  cones: HeldCones,
  ranked: boolean,
  free: boolean,
  last: IHeldSolution | null,
  tolerance: number,
  reach: number = 0,
): IHeldSolution {
  const { groups, holds, size: { length }, units } = model;
  const near: number = PART * tolerance;
  const bends: boolean = !free || groups.some(({ level }) => level.phases.some(({ resists }) => resists));
  const knots: readonly number[] = groups.flatMap((group) => group.knots.flatMap((knot) => [knot, knot + 1, knot + 2, knot + 3]));
  const limits: IMassRow[] = [];
  let laid: readonly Set<readonly number[]>[] = last ? last.laid.map((planes) => new Set(planes)) : [];
  let values: readonly number[] = last ? last.values : units.map(() => 0);
  let program: IMassProgram = { ...statics, units };
  let moved: number = Infinity;

  for (let pass: number = last ? 1 : 0; pass <= PASSES; ++pass) {
    const controls: readonly IHeldControl[] = stateHeldControls(model, cones, values, free);
    if (!laid.length) laid = controls.map(() => new Set());
    if (pass > 0) {
      let passed: boolean = false;
      for (const [index, { cone, parts }] of controls.entries()) {
        if (!cone) continue;
        const wrench: readonly number[] = parts.map((part) => readHeldSum(part, values));
        const planes: Set<readonly number[]> = laid[index]!;
        const known = cone.planes.filter((plane) => !planes.has(plane) &&
          length * plane.reduce((sum, one, row) => sum + one * (wrench[row]! - cone.rest[row]!), 0) > near + reach);
        if (!known.length) {
          const found = findWrenchPlane(cone, wrench);
          if (!found) return { type: "stalled", values: [], program, laid };
          if (length * found.away <= near + reach) continue;
          cone.planes.push(found.plane);
          known.push(found.plane);
        }
        for (const plane of known) planes.add(plane);
        passed = true;
      }
      for (const { most, force } of holds) if (most !== null) for (const first of force) {
        const own: readonly number[] = [0, 1, 2].map((axis) => values[first + axis]!);
        const size: number = Math.hypot(...own);
        if (size <= (1 + LIMIT) * most) continue;
        limits.push({ on: own.map((one, axis) => [first + axis, one / size] as const), lower: -Infinity, upper: most, unit: units[first]! });
        passed = true;
      }
      if (!passed && (!bends || moved <= near)) return { type: "solved", values, program, laid };
    }

    program = { ...statics, units, rows: [...statics.rows, ...limits, ...stateBearingRows(model, controls, laid, reach)] };
    const answer: IMassSolution = ranked ? rankMassWishes(program) : meetMassWishes(program);
    if (answer.type !== "solved") return { ...answer, program, laid };
    moved = pass > 0 ? length * Math.max(...knots.map((knot) => Math.abs(answer.values[knot]! - values[knot]!) / units[knot]!)) : Infinity;
    values = answer.values;
  }
  return { type: "stalled", values: [], program, laid };
}
