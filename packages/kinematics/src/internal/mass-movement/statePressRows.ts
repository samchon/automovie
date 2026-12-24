import type { ILevelGroup } from "./ILevelGroup";
import type { ILoadRegion } from "./ILoadRegion";
import type { IMassJump } from "./IMassJump";
import type { IMassLevelProgram } from "./IMassLevelProgram";
import type { IMassPiece } from "./IMassPiece";
import type { IMassPress } from "./IMassPress";
import type { IMassRow } from "./IMassRow";
import type { IMassSize } from "./IMassSize";
import type { IMassSquare } from "./IMassSquare";
import type { IMassStep } from "./IMassStep";
import type { IMassWishRow } from "./IMassWishRow";
import { bindMassEnds } from "./bindMassEnds";
import { equalMassRow as equal } from "./equalMassRow";
import { findMassKnot } from "./findMassKnot";
import { jumpMassState } from "./jumpMassState";
import { readPolynomial } from "./readPolynomial";
import { stateWishRows } from "./stateWishRows";

const AXES = [
  ["x", 0],
  ["z", 1],
] as const;

/** Places in a piece and their weights, by which a polynomial of degree 5 is summed exactly. */
const GAUSS: readonly (readonly [at: number, weight: number])[] = [
  [0.5 - Math.sqrt(0.15), 5 / 18],
  [0.5, 8 / 18],
  [0.5 + Math.sqrt(0.15), 5 / 18],
];

/**
 * State the level movement of a mass over contacts and flights as one program.
 *
 * Unknown are place and speed at each knot and the press point at both ends of each piece
 * with contacts, straight between them. The state at the end of a piece is a sum of the
 * unknowns at its begin, so all phases are bound together without a step of integration.
 * The press point stays inside its region, which is convex, so it does between the knots
 * too. The goal is the least integral of the squared acceleration, or of its difference
 * from that of a base.
 *
 * @reference ihmc-open-robotics-software `4d2cfccb1e`, Apache-2.0,
 *   `dynamicPlanning/comPlanning/CoMTrajectoryPlanner.java:284-327, 658, 686, 817`: the
 *   arrangement of the rows, equal place and speed at each change and a flight as a phase
 *   with weight alone. The method alone, no code. Bounds, goal and jumps are added here.
 */
export function statePressRows(
  group: ILevelGroup,
  pieces: readonly IMassPiece[],
  steps: readonly ((at: number) => IMassStep)[],
  bounds: readonly (readonly [IMassPress, IMassPress] | null)[],
  size: IMassSize,
  tolerance: number,
): IMassLevelProgram {
  const { phases, wishes: wanted } = group;
  const { length, time }: IMassSize = size;
  const [speed, fall]: readonly [number, number] = [
    length / time,
    length / (time * time),
  ];
  const units: number[] = new Array<readonly number[]>(pieces.length + 1).fill([length, speed, length, speed]).flat();
  const rows: IMassRow[] = [];
  const squares: IMassSquare[] = [];
  const presses: (readonly [number, number] | null)[] = [];
  const unknown = (): number => units.push(length, length) - 2;

  // Keep a press point inside its region. Two sides that face each other are one row.
  function stay(
    press: number,
    { sides }: ILoadRegion,
    piece: IMassPiece,
    at: number,
    index: number,
  ): void {
    const [x, z]: readonly [number, number] = [
      readPolynomial(piece.drift.x, at),
      readPolynomial(piece.drift.z, at),
    ];
    const told = sides.map((side) => ({
      ...side,
      most: side.most - side.x * x - side.z * z,
    }));
    for (const [first, side] of told.entries()) {
      const second: number = told.findIndex(
        (one) => one.x === -side.x && one.z === -side.z,
      );
      if (second >= 0 && second < first) continue;
      const least: number = second < 0 ? -Infinity : -told[second]!.most;
      const flat: boolean = side.most - least <= Number.EPSILON * 1024 * length;
      const middle: number = (side.most + least) / 2;
      rows.push({
        on: [
          [press, side.x],
          [press + 1, side.z],
        ],
        lower: flat ? middle : least,
        upper: flat ? middle : side.most,
        unit: length,
        states: "region",
        piece: index,
      });
    }
  }

  for (const [index, piece] of pieces.entries()) {
    const step: (at: number) => IMassStep = steps[index]!;
    const last: IMassPiece | undefined = pieces[index - 1];
    const next: IMassPiece | undefined = pieces[index + 1];
    const own: readonly [IMassPress, IMassPress] | null = bounds[index]!;
    const changed: boolean = last !== undefined && last.phase !== piece.phase;
    let press: readonly [number, number] | null = null;
    if (own) {
      const before: readonly [number, number] | null | undefined = presses[index -
        1];
      const moved: readonly number[] = AXES.map(([axis]) => (last && changed
        ? readPolynomial(last.drift[axis], last.length) - readPolynomial(piece.drift[axis], 0)
        : 0));
      const goes: boolean = !!before && own[0].joined;
      const shared: boolean = goes && moved.every((one) => one === 0);
      const first: number = shared ? before![1] : unknown();
      press = [first, unknown()];
      if (goes && !shared)
        for (const [, axis] of AXES)
        rows.push(equal([[first + axis, 1], [before![1] + axis, -1]], moved[axis]!, length));
      if (!shared || changed) stay(first, own[0].region, piece, 0, index);
      stay(press[1], own[1].region, piece, piece.length, index);

      const { joins, contacts, source } = phases[piece.phase]!;
      if (before && last && changed && joins.length && contacts.length === source.contacts.length &&
        Math.abs(readPolynomial(piece.plane, 0) - readPolynomial(last.plane, last.length)) <= tolerance) {
        // The load of both before, about the same place, is the load after.
        const [all, was]: readonly [number, number] = [
          readPolynomial(piece.press, 0),
          readPolynomial(last.press, last.length),
        ];
        const height: number = readPolynomial(piece.plane, 0);
        for (const [axis, number] of AXES) {
          let sum: number = was * readPolynomial(last.drift[axis], last.length) -
            all * readPolynomial(piece.drift[axis], 0);
          for (const { mass, centre, acceleration } of joins)
            sum +=
              mass * ((acceleration.y +
              group.gravity) * centre[axis] -
              (centre.y -
              height) * acceleration[axis]);
          rows.push(
            equal(
              [
                [first + number, all],
                [before[1] + number, -was],
              ],
              sum,
              piece.mass * group.gravity * length || length,
            ),
          );
        }
      }
    }
    presses.push(press);

    const whole: IMassStep = step(piece.length);
    const jumps: readonly IMassJump[] | undefined = next && next.phase !== piece.phase
      ? AXES.map(([axis]) => jumpMassState(phases[next.phase]!, axis))
      : undefined;
    for (const [axis, number] of AXES) {
      const { kept, place, speed: gained }: IMassJump = jumps?.[number] ??
        { kept: 1, place: 0, speed: 0, acceleration: 0 };
      const [from, to]: readonly [number, number] = [
        4 * index + 2 * number,
        4 * index + 4 + 2 * number,
      ];
      const terms: readonly number[] = press
        ? [from, from + 1, press[0] + number, press[1] + number]
        : [from, from + 1];
      const sum = (
        factors: readonly number[],
        factor: number,
      ): readonly (readonly [number, number])[] => terms.map((one, order) => [
        one,
        factor * factors[order]!,
      ]);
      rows.push(
        equal(
          [...sum(whole.place, kept), [to, -1]],
          -kept * whole.placed[number] - place,
          length,
        ),
      );
      rows.push(
        equal(
          [...sum(whole.speed, kept), [to + 1, -1]],
          -kept * whole.sped[number] - gained,
          speed,
        ),
      );
      if (press) for (const [part, weight] of GAUSS) {
        const at: number = part * piece.length;
        const { place: factors, placed }: IMassStep = step(at);
        const over: number = 1 / readPolynomial(piece.arm, at);
        const [carry, load]: readonly [number, number] = [
          readPolynomial(piece.carry, at) * over,
          readPolynomial(piece.press, at) * over,
        ];
        const pushes: readonly number[] = [
          0,
          0,
          load * (1 - part),
          load * part,
        ];
        squares.push({
          on: terms.map((one, order) => [
            one,
            carry * factors[order]! - pushes[order]!,
          ]),
          value: readPolynomial(piece.base[axis], at) - carry * placed[number] - readPolynomial(piece.aside[axis], at) * over,
          weight: (weight * piece.length) / time,
        });
      }
    }
  }

  rows.push(...bindMassEnds(group, pieces, bounds, presses, size, tolerance));
  const spans = pieces.map(({ begin, length: long }) => ({
    phase: 0,
    begin,
    end: begin + long,
    height: [],
  }));
  const last: IMassPiece = pieces[pieces.length - 1]!;
  const wishes: IMassWishRow[] = wanted.flatMap((wish) => {
    const knot: number = findMassKnot(spans, wish.second);
    return stateWishRows(
      wish,
      4 * knot,
      pieces[knot]?.height[0] ?? readPolynomial(last.height, last.length),
      length,
      tolerance,
    );
  });
  return { units, size: fall, rows, squares, wishes, presses, steps };
}
