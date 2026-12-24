import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPhase } from "./ILevelPhase";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassForces } from "./IMassForces";
import type { IMassSpan } from "./IMassSpan";
import type { IWrenchForm } from "./IWrenchForm";
import { addPolynomials as add } from "./addPolynomials";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial as derive } from "./derivePolynomial";
import { multiplyPolynomials as multiply } from "./multiplyPolynomials";
import { sumMassForces } from "./sumMassForces";

const AXES = ["x", "y", "z"] as const;

/**
 * State the force and the moment that everything that bears a group gives over a piece.
 *
 * By Newton and Euler with the mass `m`, a mass `K` that moves along without weight and the
 * point `d` that moments are told about:
 *
 * `R = (m + K) c'' + m g up - F`
 * `N = (c - d) x (R + F_p) - sum((p - d) x F_p) - M + H'`
 *
 * where `F` are all forces from outside, `F_p` those of them that act at places `p`, `M`
 * moments from outside and `H'` the change of the inner momentum. The height is known, so
 * all but the moment about the upright line is linear in what is unknown. A product of two
 * unknown numbers is taken by its value and its rates at the last answer, where it is exact.
 *
 * @param about The point that moments are told about, over the piece.
 * @param last The eight unknown numbers of the piece at the last answer.
 * @returns The forms of the force and of the moment along x, y and z.
 */
export function stateWrenchForms(
  group: ILevelGroup,
  span: IMassSpan,
  about: ILevelPolynomials,
  last: readonly number[],
): { readonly force: readonly IWrenchForm[]; readonly moment: readonly IWrenchForm[] } {
  const { phases, gravity, turn, set } = group;
  const { source: { mass, applied, inner }, resists }: ILevelPhase = phases[span.phase]!;
  const h: number = span.end - span.begin;
  const known = (value: readonly number[]): IWrenchForm => [
    ...new Array<readonly number[]>(8).fill([0]),
    value,
  ];
  const own = (
    first: number,
    polynomials: readonly (readonly number[])[],
  ): IWrenchForm =>
    Array.from({ length: 9 }, (_, index) => polynomials[index - first] ?? [0]);
  const plus = (
    a: IWrenchForm,
    b: IWrenchForm,
    factor: number = 1,
  ): IWrenchForm => a.map((one, index) => add(one, b[index]!, factor));
  const times = (a: IWrenchForm, factor: readonly number[]): IWrenchForm => a.map(
    (one) => multiply(one, factor),
  );
  const value = (form: IWrenchForm): readonly number[] => last.reduce<readonly number[]>(
    (sum, one, index) => add(sum, form[index]!, one),
    form[8]!,
  );
  const product = (a: IWrenchForm, b: IWrenchForm): IWrenchForm => {
    const [left, right]: readonly [readonly number[], readonly number[]] = [
      value(a),
      value(b),
    ];
    return plus(
      plus(times(a, right), times(b, left)),
      known(multiply(left, right)),
      -1,
    );
  };

  const place: readonly (readonly number[])[] = [
    [1],
    [0, 1],
    [0, 0, 1 / 2, -1 / (6 * h)],
    [0, 0, 0, 1 / (6 * h)],
  ];
  const rate: readonly (readonly number[])[] = [
    [0],
    [0],
    [1, -1 / h],
    [0, 1 / h],
  ];
  const rises: IWrenchForm = known(derive(derive(span.height)));
  const rates: readonly IWrenchForm[] = [own(0, rate), rises, own(4, rate)];
  const { all, away }: IMassForces = sumMassForces(group, span);
  const force: readonly IWrenchForm[] = AXES.map((axis, row) => {
    let sum: IWrenchForm = plus(
      times(rates[row]!, [mass]),
      known(all[axis]),
      -1,
    );
    if (row === 1) sum = plus(sum, known([mass * gravity]));
    for (const [column, one] of rates.entries())
      if (resists) sum = plus(sum, one, resists[row]![column]!);
    return sum;
  });

  // The moments that do not hang on the movement.
  let still: ILevelPolynomials = { x: [0], y: [0], z: [0] };
  const gather = (more: ILevelPolynomials, factor: number): void => {
    still =
      { x: add(still.x, more.x, factor), y: add(still.y, more.y, factor), z: add(still.z, more.z, factor) };
  };
  for (const { force: pushed, moment: turned, at } of applied) {
    if (at) {
      const [p, f]: readonly [ILevelPolynomials, ILevelPolynomials] = [
        cutLevelCurve(at, span, turn, set),
        cutLevelCurve(pushed, span, turn),
      ];
      const [x, y, z] = AXES.map((axis) => add(p[axis], about[axis], -1));
      gather(
        {
          x: add(multiply(y!, f.z), multiply(z!, f.y), -1),
          y: add(multiply(z!, f.x), multiply(x!, f.z), -1),
          z: add(multiply(x!, f.y), multiply(y!, f.x), -1),
        },
        -1,
      );
    }
    if (turned) gather(cutLevelCurve(turned, span, turn), -1);
  }
  if (inner) {
    const { x, y, z }: ILevelPolynomials = cutLevelCurve(inner, span, turn);
    gather({ x: derive(x), y: derive(y), z: derive(z) }, 1);
  }
  const arms: readonly IWrenchForm[] = [own(0, place), known(span.height), own(4, place)].map(
    (form, row) => plus(form, known(about[AXES[row]!]), -1),
  );
  const carried: readonly IWrenchForm[] = AXES.map((axis, row) =>
    plus(force[row]!, known(away[axis])),
  );
  const moment: readonly IWrenchForm[] = AXES.map((axis, row) => {
    const [next, after]: readonly [number, number] = [
      (row + 1) % 3,
      (row + 2) % 3,
    ];
    return plus(
      plus(
        product(arms[next]!, carried[after]!),
        product(arms[after]!, carried[next]!),
        -1,
      ),
      known(still[axis]),
    );
  });
  return { force, moment };
}
