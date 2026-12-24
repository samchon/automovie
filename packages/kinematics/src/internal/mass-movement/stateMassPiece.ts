import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";

import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPhase } from "./ILevelPhase";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassForces } from "./IMassForces";
import type { IMassPiece } from "./IMassPiece";
import type { IMassSpan } from "./IMassSpan";
import { addPolynomials as add } from "./addPolynomials";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial as derive } from "./derivePolynomial";
import { fallMass } from "./fallMass";
import { multiplyPolynomials as multiply } from "./multiplyPolynomials";
import { sumMassForces } from "./sumMassForces";

const NONE: ILevelPolynomials = { x: [0], y: [0], z: [0] };

/**
 * Put height, contacts and forces from outside into the law of the level movement.
 *
 * By Newton and Euler, with the lever `h` of the centre above the plane, the upward force
 * `R` of the contacts and forces `F` at places `p` above the plane:
 *
 * `m h x'' = (R + F_y) x - R e + p_y F_x - p_x F_y - M + H' + h F_c`
 *
 * where `F_c` acts at the centre, `M` are moments from outside and `H'` is the change of
 * the inner momentum.
 *
 * @reference Caron, Escande, Lanari and Mallein, Capturability-Based Pattern Generation
 *   for Walking With Variable Height, IEEE Transactions on Robotics 36(2), 2020,
 *   arXiv 1801.07022: `c'' = lambda (c - r) + g` with a height that changes. The forces
 *   from outside, the moments and the inner momentum are added here.
 */
export function stateMassPiece(
  group: ILevelGroup,
  span: IMassSpan,
): IMassPiece {
  const { phases, gravity, turn, set, base: given } = group;
  const { source: { mass }, contacts, bears, resists }: ILevelPhase = phases[span.phase]!;
  const { all, away, about }: IMassForces = sumMassForces(group, span);
  const wanted: ILevelPolynomials | null = given &&
    cutLevelCurve(given, span, turn, set);
  const base: Pick<ILevelPolynomials, "x" | "z"> = wanted
    ? { x: derive(derive(wanted.x)), z: derive(derive(wanted.z)) }
    : NONE;
  const common = {
    phase: span.phase,
    begin: span.begin,
    length: span.end - span.begin,
    mass,
    height: span.height,
    base,
    outer: all,
  };
  if (!bears) {
    const { x, z }: ILevelPolynomials = resists ? fallMass(group, span) : all;
    const aside = resists
      ? { x: x.map((one) => one * mass), z: z.map((one) => one * mass) }
      : { x, z };
    return {
      ...common,
      bears,
      plane: [0],
      drift: NONE,
      carry: [0],
      press: [0],
      arm: [mass],
      aside,
    };
  }

  let drift: ILevelPolynomials = NONE;
  for (const { moves } of contacts) {
    if (!moves) continue;
    const { x, y, z }: ILevelPolynomials = cutLevelCurve(moves, span, turn);
    const part: number = 1 / contacts.length;
    drift =
      { x: add(drift.x, x, part), y: add(drift.y, y, part), z: add(drift.z, z, part) };
  }
  const plane: readonly number[] = add(
    [V.mean(contacts.flatMap(({ corners }) => corners)).y],
    drift.y,
  );
  const lever: readonly number[] = add(span.height, plane, -1);
  const press: readonly number[] = add(
    [mass * gravity],
    add(
      derive(derive(span.height)).map((one) => one * mass),
      all.y,
      -1,
    ),
  );
  const gather = (axis: "x" | "z"): number[] => add(
    add(
      add(about[axis], multiply(plane, away[axis]), -1),
      multiply(lever, add(all[axis], away[axis], -1)),
    ),
    multiply(press, drift[axis]),
    -1,
  );
  return {
    ...common,
    bears,
    plane,
    drift,
    press,
    carry: add(press, away.y),
    arm: lever.map((one) => one * mass),
    aside: { x: gather("x"), z: gather("z") },
  };
}
