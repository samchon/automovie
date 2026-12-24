import type { IHeldModel } from "./IHeldModel";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassJump } from "./IMassJump";
import type { IMassProgram } from "./IMassProgram";
import type { IMassRow } from "./IMassRow";
import type { IMassSquare } from "./IMassSquare";
import type { IMassWishRow } from "./IMassWishRow";
import { bindHeldEnds } from "./bindHeldEnds";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial as derive } from "./derivePolynomial";
import { equalMassRow as equal } from "./equalMassRow";
import { fallMass } from "./fallMass";
import { findMassKnot } from "./findMassKnot";
import { flyMass } from "./flyMass";
import { jumpMassState } from "./jumpMassState";
import { readPolynomial } from "./readPolynomial";
import { stateLimitedRows } from "./stateLimitedRows";
import { stateWishRows } from "./stateWishRows";

const AXES = [
  ["x", 0],
  ["z", 1],
] as const;

/** Places in a piece by whose mean a polynomial of degree 3 is summed exactly. */
const GAUSS: readonly number[] = [
  0.5 - Math.sqrt(1 / 12),
  0.5 + Math.sqrt(1 / 12),
];

/**
 * State everything of a joint movement that does not hang on what the contacts can give.
 *
 * Over a piece the acceleration is straight between its ends, so place and speed at the end
 * are sums of the numbers at the begin. The goal is the least integral of the squared
 * acceleration of each mass, by its part of all, or of its difference from that of a base,
 * with that of the forces of the holds.
 */
export function stateHeldRows(
  model: IHeldModel,
  tolerance: number,
): Omit<IMassProgram, "units"> {
  const { groups, holds, degree, mass: whole, size: { length, time } } = model;
  const [speed, fall]: readonly [number, number] = [
    length / time,
    length / (time * time),
  ];
  const rows: IMassRow[] = [];
  const squares: IMassSquare[] = [];
  const wishes: IMassWishRow[] = [];

  for (const group of groups) {
    const { level, pieces, knots, pushes }: IHeldModel.IGroup = group;
    const { phases, base, turn, set, wishes: wanted } = level;
    for (const [index, piece] of pieces.entries()) {
      const h: number = piece.end - piece.begin;
      const next = pieces[index + 1];
      const own: readonly [number, number, number, number] | null = pushes[index]!;
      const last: readonly [number, number, number, number] | null | undefined = pushes[index -
        1];
      const falls: ILevelPolynomials = fallMass(level, piece);
      const wanting: ILevelPolynomials | null = base && !piece.rest
        ? cutLevelCurve(base, piece, turn, set)
        : null;
      const [begin, end] = piece.sides;
      for (const [axis, number] of AXES) {
        const { kept, place, speed: gained }: IMassJump = next && next.phase !== piece.phase
          ? jumpMassState(phases[next.phase]!, axis)
          : { kept: 1, place: 0, speed: 0, acceleration: 0 };
        const [from, to]: readonly [number, number] = [
          knots[index]! + 2 * number,
          knots[index + 1]! + 2 * number,
        ];
        if (!own) {
          const flight: readonly number[] = flyMass(0, 0, falls[axis]);
          rows.push(
            equal(
              [
                [from, kept],
                [from + 1, kept * h],
                [to, -1],
              ],
              -kept * readPolynomial(flight, h) - place,
              length,
            ),
          );
          rows.push(
            equal(
              [
                [from + 1, kept],
                [to + 1, -1],
              ],
              -kept * readPolynomial(derive(flight), h) - gained,
              speed,
            ),
          );
          continue;
        }
        const [a0, a1]: readonly [number, number] = [
          own[2 * number]!,
          own[2 * number + 1]!,
        ];
        rows.push(
          equal(
            [
              [from, kept],
              [from + 1, kept * h],
              [a0, (kept * h * h) / 3],
              [a1, (kept * h * h) / 6],
              [to, -1],
            ],
            -place,
            length,
          ),
        );
        rows.push(
          equal(
            [
              [from + 1, kept],
              [a0, (kept * h) / 2],
              [a1, (kept * h) / 2],
              [to + 1, -1],
            ],
            -gained,
            speed,
          ),
        );
        if (begin.free)
          rows.push(equal([[a0, 1]], readPolynomial(falls[axis], 0), fall));
        if (end.free)
          rows.push(equal([[a1, 1]], readPolynomial(falls[axis], h), fall));
        if (last && begin.joined && !begin.slips && a0 !== last[2 * number +
          1]) {
          const entered: IMassJump = jumpMassState(phases[piece.phase]!, axis);
          rows.push(
            equal(
              [
                [a0, 1],
                [last[2 * number + 1]!, -entered.kept],
              ],
              entered.acceleration,
              fall,
            ),
          );
        }
        const wantedRate: readonly number[] = wanting
          ? derive(derive(wanting[axis]))
          : [0];
        for (const at of GAUSS)
          squares.push({
            on: [[a0, 1 - at], [a1, at]], value: readPolynomial(wantedRate, at * h),
            weight: (phases[piece.phase]!.source.mass / whole) * (h / (2 * time)),
          });
      }
    }
    rows.push(...bindHeldEnds(group, model.size, tolerance));
    const real = pieces.filter(({ rest }) => !rest);
    const final = real[real.length - 1]!;
    for (const wish of wanted) {
      const knot: number = findMassKnot(real, wish.second);
      wishes.push(
        ...stateWishRows(wish, knots[knot]!, real[knot]?.height[0] ?? readPolynomial(final.height, final.end - final.begin), length, tolerance),
      );
    }
  }

  for (const { number, cell, force, moment, fades } of holds) {
    const piece = groups.flatMap(({ pieces }) => pieces).find(
      (one) => one.cell === cell && one.holds.some((hold) => hold.number === number),
    )!;
    const weight: number = (HOLD *
      (piece.end -
      piece.begin)) /
      ((degree +
      1) *
      time);
    for (
      const [controls, unit, newtons] of
      [[force, whole, whole * fall], [moment ?? [], whole * length, whole * fall * length]] as const
    )
      for (const [control, first] of controls.entries()) for (
        const axis of
        [0, 1, 2]
      ) {
        squares.push({ on: [[first + axis, 1 / unit]], value: 0, weight });
        if ((control === 0 &&
          fades[0]) || (control === degree &&
          fades[1]))
          rows.push(equal([[first + axis, 1]], 0, newtons));
      }
  }
  rows.push(...stateLimitedRows(model));
  return { size: fall, rows, squares, wishes };
}

/**
 * Weight of the squared force of a hold, as an acceleration of all masses, against that of
 * the masses. Two that can stand alone then do not lean on each other. From 100 to a million
 * trials kept their distances within a millimetre.
 */
const HOLD: number = 1e4;
