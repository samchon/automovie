import type { IAutoMovieQuantity } from "@automovie/interface";
import {
  AutoMovieKinematicsStatementMeasuring,
  type AutoMovieKinematicsPoseSolve,
} from "@automovie/kinematics";

import type { ISolvedKnot } from "./ISolvedKnot";

/**
 * Below this share of the firmness of its base a pose is told. Of the poses above it, 4.6 % still
 * turned into another one by a small edit in the trials of the plan.
 */
const FIRM: number = 1 / 2;

/**
 * Tell whether a small change of what is asked may turn a solved pose into another one, and which
 * statement has moved it farthest from where it was.
 *
 * How far that was is read on the pose before the solve. It is asked for a pose that is not firm
 * alone, so any other one costs nothing.
 *
 * @param asked The question of the solve.
 * @param statements The statements of its part, by their numbers in the staging.
 */
export function findUnsteady(
  asked: AutoMovieKinematicsPoseSolve.IProps,
  { firm }: Pick<AutoMovieKinematicsPoseSolve.ISolved, "firm">,
  statements: Int32Array,
): readonly ISolvedKnot.IUnsteady[] {
  if (firm === null || firm >= FIRM) return [];
  const misses: readonly IMiss[] = Array.from(asked.part.statements).flatMap(
    (statement, index) => missesOf(asked, statement, index),
  );
  if (misses.length === 0) return [];
  const { index, moved }: IMiss = misses.reduce(
    (one, other) => (other.share > one.share ? other : one),
  );
  return [{ statement: statements[index]!, moved, firm }];
}

/** How far one statement was missed before the solve, over its directions of one unit. */
interface IMiss {
  readonly index: number;
  readonly moved: IAutoMovieQuantity;

  /** In tolerances, so metres and degrees can be compared. */
  readonly share: number;
}

function missesOf(
  asked: AutoMovieKinematicsPoseSolve.IProps,
  statement: number,
  index: number,
): readonly IMiss[] {
  const { rows } = AutoMovieKinematicsStatementMeasuring.measure({
    ...asked,
    statement,
    pose: asked.near,
    unknowns: [],
  }).value;
  const units: Map<IAutoMovieQuantity["unit"], { readonly squares: number; readonly tolerance: number }> = new Map();
  for (const { value, unit, least, most, tolerance } of rows) {
    const missing: number = Math.max(0, least - value, value - most);
    const sum = units.get(unit) ?? { squares: 0, tolerance };
    units.set(unit, {
      squares: sum.squares + missing * missing,
      tolerance: Math.min(sum.tolerance, tolerance),
    });
  }
  return [...units].flatMap(
    ([unit, { squares, tolerance }]): readonly IMiss[] =>
      squares > 0
        ? [
            {
              index,
              moved: { value: Math.sqrt(squares), unit },
              share: Math.sqrt(squares) / tolerance,
            },
          ]
        : [],
  );
}
