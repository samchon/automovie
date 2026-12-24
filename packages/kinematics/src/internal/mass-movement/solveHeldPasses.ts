import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HELD_PART } from "./HELD_PART";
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

/** Part of its last step that a pass may still move the answer. One that comes to rest is far below it. */
const FALLS: number = 1 / 2;

/**
 * Solve a joint movement in passes, each of which is one convex program.
 *
 * What the contacts can give enters as planes, and only where an answer passes them. Where
 * no known plane is passed, the nearest wrench that the contacts can give is sought, and
 * the plane between both joins. A product of two unknown numbers is taken around the last
 * answer, so the planes are always asked of the true movement. One that passes nothing is an
 * answer. Where there are such products it may be the best one only for the numbers around which
 * they were taken. Then the passes go on as long as each moves it at most half as far as the one
 * before, and the last one that passed nothing stands.
 *
 * @param statics What does not hang on the contacts.
 * @param ranked Whether the wishes yield by their ranks, or all have to be met.
 * @param free Whether the moment about the upright line is left open.
 * @param last An answer to begin from, with planes that were found for the same contacts. With
 *   planes alone the search begins at 0 and asks them from the first pass on.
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
  last: Pick<IHeldSolution, "values" | "laid"> | null,
  tolerance: number,
  reach: number = 0,
): IHeldSolution {
  const { groups, holds, degree, size: { length }, units } = model;
  const near: number = HELD_PART * tolerance;
  const begins: boolean = last !== null && last.values.length > 0;
  const bends: boolean = !free ||
    groups.some(({ level }) => level.phases.some((
    { resists },
  ) => resists));
  const knots: readonly number[] = groups.flatMap((group) =>
    group.knots.flatMap((knot) => [knot, knot + 1, knot + 2, knot + 3]),
  );
  const limits: IMassRow[] = [];
  let laid: readonly Set<readonly number[]>[] = last
    ? last.laid.map((planes) => new Set(planes))
    : [];
  let values: readonly number[] = begins ? last!.values : units.map(() => 0);
  let program: IMassProgram = { ...statics, units };
  let moved: number = Infinity;
  let before: number = Infinity;
  let kept: IHeldSolution | null = null;

  for (let pass: number = begins ? 1 : 0; pass <= PASSES; ++pass) {
    const controls: readonly IHeldControl[] = stateHeldControls(
      model,
      cones,
      values,
      free,
    );
    if (!laid.length) laid = controls.map(() => new Set());
    if (pass > 0) {
      let passed: boolean = false;
      for (
        const [index, { group, piece, control, cone, parts }] of
        controls.entries()
      ) {
        if (!cone) continue;
        const wrench: readonly number[] = parts.map((part) =>
          readHeldSum(part, values),
        );
        const [begin] = groups[group]!.pieces[piece]!.sides;
        // What nothing gives is asked by rows of its own, which speak of the numbers of the pass before.
        const asked: readonly (readonly number[])[] = control === 0 && begin.inside && !begin.slips
          ? []
          : control === 0 || control === degree
            ? [...cone.equal, ...cone.ends]
            : cone.equal;
        if (
          asked.some((direction) => length * Math.abs(direction.reduce((
          sum,
          one,
          row,
        ) => sum + one * (wrench[row]! - cone.rest[row]!), 0)) > near + reach)
        )
          passed = true;
        const planes: Set<readonly number[]> = laid[index]!;
        const known = cone.planes.filter((plane) => !planes.has(plane) &&
          length * plane.reduce((sum, one, row) => sum + one * (wrench[row]! - cone.rest[row]!), 0) > near + reach);
        if (!known.length) {
          const found = findWrenchPlane(cone, wrench);
          if (!found)
            return kept ??
            { type: "stalled", values: [], program, laid };
          if (length * found.away <= near + reach) continue;
          cone.planes.push(found.plane);
          known.push(found.plane);
        }
        for (const plane of known) planes.add(plane);
        passed = true;
      }
      for (const { most, force } of holds) if (most !== null) for (
        const first of
        force
      ) {
        const own: readonly number[] = [0, 1, 2].map(
          (axis) => values[first + axis]!,
        );
        const size: number = AutoMovieGeometryMath.hypot(
          own[0]!,
          own[1]!,
          own[2]!,
        );
        if (size <= (1 + LIMIT) * most) continue;
        limits.push({
          on: own.map((one, axis) => [first + axis, one / size] as const),
          lower: -Infinity,
          upper: most,
          unit: units[first]!,
        });
        passed = true;
      }
      if (!passed) {
        kept =
          { type: "solved", values, program, laid: laid.map((planes) => new Set(planes)) };
        if (!bends || moved <= near || moved > FALLS * before) return kept;
        before = moved;
      }
    }

    program =
      { ...statics, units, rows: [...statics.rows, ...limits, ...stateBearingRows(model, controls, laid, reach)] };
    const answer: IMassSolution = ranked
      ? rankMassWishes(program)
      : meetMassWishes(program);
    if (answer.type !== "solved") return kept ?? { ...answer, program, laid };
    moved =
      pass > 0 ? length * Math.max(...knots.map((knot) => Math.abs(answer.values[knot]! - values[knot]!) / units[knot]!)) : Infinity;
    values = answer.values;
  }
  return kept ?? { type: "stalled", values: [], program, laid };
}

/** Part of its limit by which the force of a hold may pass it before a plane is laid. */
const LIMIT: number = 1e-3;
