import type { ILevelGroup } from "./ILevelGroup";
import type { IMassHeightProgram } from "./IMassHeightProgram";
import type { IMassJump } from "./IMassJump";
import type { IMassRow } from "./IMassRow";
import type { IMassSize } from "./IMassSize";
import type { IMassSpan } from "./IMassSpan";
import type { IMassSquare } from "./IMassSquare";
import type { IMassWishRow } from "./IMassWishRow";
import { boundPhaseLift } from "./boundPhaseLift";
import { controlPolynomial } from "./controlPolynomial";
import { cutLevelCurve } from "./cutLevelCurve";
import { derivePolynomial } from "./derivePolynomial";
import { fallMass } from "./fallMass";
import { findMassKnot } from "./findMassKnot";
import { flyMass } from "./flyMass";
import { jumpMassState } from "./jumpMassState";
import { readPolynomial } from "./readPolynomial";
import { sumMassForces } from "./sumMassForces";
import { turnsToSlide } from "./turnsToSlide";

/** Places in a span at which a square of straight lines is summed exactly, each with half its length. */
const GAUSS: readonly number[] = [
  0.5 - Math.sqrt(1 / 12),
  0.5 + Math.sqrt(1 / 12),
];

/**
 * State the height of a mass over contacts and flights as one program.
 *
 * Unknown are its height and speed at each knot and its acceleration at both ends of
 * each span with contacts, straight between them. So a span is a cubic, and a flight is
 * decided by its begin. Where contacts begin or end with a flight they give no force, so
 * the load grows from 0 and fades to 0. The goal is the least integral of the squared
 * acceleration, or of its difference from that of a base. Where a contact begins or ends to slide
 * its friction jumps, and the acceleration may too.
 *
 * Height `k` is unknown `2 k` and its speed `2 k + 1`.
 *
 * @param rests Spans at the end that only show that the mass can still come to rest.
 */
export function stateMassHeight(
  group: ILevelGroup,
  spans: readonly IMassSpan[],
  { length, time }: IMassSize,
  rests: number,
): IMassHeightProgram {
  const { phases, start, end, wishes: wanted, base, repeats, gravity, turn, set } = group;
  const [speed, fall]: readonly [number, number] = [
    length / time,
    length / (time * time),
  ];
  const units: number[] = new Array<readonly number[]>(spans.length + 1).fill([length, speed]).flat();
  const rows: IMassRow[] = [];
  const squares: IMassSquare[] = [];
  const pushes: (readonly [number, number] | null)[] = [];

  for (const [index, span] of spans.entries()) {
    const { source, bears, resists } = phases[span.phase]!;
    const h: number = span.end - span.begin;
    const next: IMassSpan | undefined = spans[index + 1];
    const last: IMassSpan | undefined = spans[index - 1];
    const jump: IMassJump | undefined = next && next.phase !== span.phase
      ? jumpMassState(phases[next.phase]!, "y")
      : undefined;
    const { kept, place, speed: gained } = jump ??
      { kept: 1, place: 0, speed: 0 };
    const [y0, s0, y1, s1]: readonly [number, number, number, number] = [
      2 * index,
      2 * index + 1,
      2 * index + 2,
      2 * index + 3,
    ];
    let accelerations: readonly [number, number] | null = null;
    if (bears) {
      const before: readonly [number, number] | null | undefined = pushes[index -
        1];
      const entered: IMassJump | undefined = last && last.phase !== span.phase
        ? jumpMassState(phases[span.phase]!, "y")
        : undefined;
      const joined: boolean = phases[span.phase]!.joins.length === 0;
      const slips: boolean = !!last &&
        turnsToSlide(phases[last.phase]!, phases[span.phase]!, span.begin);
      const a0: number = before && !slips && (joined || !entered)
        ? before[1]
        : units.push(fall) - 1;
      const a1: number = units.push(fall) - 1;
      accelerations = [a0, a1];
      if (before && entered && !slips && a0 !== before[1])
        rows.push({ on: [[a0, 1], [before[1], -entered.kept]], lower: entered.acceleration, upper: entered.acceleration, unit: fall });
      rows.push({
        on: [
          [y0, kept],
          [s0, kept * h],
          [a0, (kept * h * h) / 3],
          [a1, (kept * h * h) / 6],
          [y1, -1],
        ],
        lower: -place,
        upper: -place,
        unit: length,
      });
      rows.push({
        on: [
          [s0, kept],
          [a0, (kept * h) / 2],
          [a1, (kept * h) / 2],
          [s1, -1],
        ],
        lower: -gained,
        upper: -gained,
        unit: speed,
      });
      // What moves along resists the level motion too, which is not known yet. The level program counts that part.
      const whole: number = source.mass + (resists ? resists[1]![1]! : 0);
      const lift: readonly number[] = sumMassForces(group, span).all.y;
      const bounds = boundPhaseLift(phases[span.phase]!, span, turn);
      const free: readonly [boolean, boolean] = [
        !!last && !phases[last.phase]!.bears,
        !!next && !phases[next.phase]!.bears,
      ];
      for (const [side, unknown] of accelerations.entries()) {
        const fallen: number = (readPolynomial(lift, side * h) -
          source.mass * gravity) /
          whole;
        const [weakest, strongest] = bounds[side ? bounds.length - 1 : 0]!;
        if (free[side] && (side === 1 ||
          joined))
          rows.push({ on: [[unknown, 1]], lower: fallen, upper: fallen, unit: fall });
        else if (weakest > -Infinity || strongest < Infinity)
          rows.push({ on: [[unknown, 1]], lower: fallen + weakest / whole, upper: fallen + strongest / whole, unit: fall, states: "load", piece: index });
      }
      // A bound that changes is asked between the ends too, at the control numbers of its curve.
      if (bounds.length > 1) {
        const controls: readonly number[] = controlPolynomial(
          lift,
          h,
          bounds.length - 1,
        );
        for (const [control, [weakest, strongest]] of bounds.entries()) {
          const part: number = control / (bounds.length - 1);
          if (
            part === 0 ||
            part === 1 ||
            (weakest === -Infinity &&
            strongest === Infinity)
          )
            continue;
          const fallen: number = (controls[control]! -
            source.mass * gravity) /
            whole;
          rows.push({
            on: [
              [a0, 1 - part],
              [a1, part],
            ],
            lower: fallen + weakest / whole,
            upper: fallen + strongest / whole,
            unit: fall,
            states: "load",
            piece: index,
          });
        }
      }
      if (source.heights)
        for (const knot of [y0, y1])
          rows.push({ on: [[knot, 1]], lower: source.heights[0], upper: source.heights[1], unit: length, states: "height", piece: index });
      const wantedRate: readonly number[] = base && index < spans.length - rests
        ? derivePolynomial(
            derivePolynomial(cutLevelCurve(base, span, turn, set).y),
          )
        : [0];
      for (const at of GAUSS)
        squares.push({ on: [[a0, 1 - at], [a1, at]], value: readPolynomial(wantedRate, at * h), weight: h / (2 * time) });
    } else {
      const flight: readonly number[] = flyMass(0, 0, fallMass(group, span).y);
      const [risen, faster]: readonly [number, number] = [
        readPolynomial(flight, h),
        readPolynomial(derivePolynomial(flight), h),
      ];
      rows.push({
        on: [
          [y0, kept],
          [s0, kept * h],
          [y1, -1],
        ],
        lower: -place - kept * risen,
        upper: -place - kept * risen,
        unit: length,
      });
      rows.push({
        on: [
          [s0, kept],
          [s1, -1],
        ],
        lower: -gained - kept * faster,
        upper: -gained - kept * faster,
        unit: speed,
      });
    }
    pushes.push(accelerations);
  }

  const entry: IMassJump = jumpMassState(phases[0]!, "y");
  const knots: number = spans.length;
  const [first, final]: readonly (readonly [number, number] | null | undefined)[] = [
    pushes[0],
    pushes[knots - 1],
  ];
  const height: number = entry.kept * start.centre.y + entry.place;
  rows.push({ on: [[0, 1]], lower: height, upper: height, unit: length });
  if (repeats) {
    const shift: number = turn.enter(repeats.shift).y;
    rows.push({
      on: [
        [2 * knots, 1],
        [0, -1],
      ],
      lower: shift,
      upper: shift,
      unit: length,
    });
    rows.push({
      on: [
        [2 * knots + 1, 1],
        [1, -1],
      ],
      lower: 0,
      upper: 0,
      unit: speed,
    });
    if (first && final)
      rows.push({ on: [[final[1], 1], [first[0], -1]], lower: 0, upper: 0, unit: fall });
  } else {
    const begun: number = entry.kept * start.velocity.y + entry.speed;
    rows.push({ on: [[1, 1]], lower: begun, upper: begun, unit: speed });
    if (start.acceleration && first) {
      const own: number = entry.kept * start.acceleration.y +
        entry.acceleration;
      rows.push({ on: [[first[0], 1]], lower: own, upper: own, unit: fall });
    }
    if (end || rests) {
      if (end)
        rows.push({ on: [[2 * knots, 1]], lower: end.centre.y, upper: end.centre.y, unit: length, states: "end" });
      const ended: number = end ? end.velocity.y : 0;
      rows.push({
        on: [[2 * knots + 1, 1]],
        lower: ended,
        upper: ended,
        unit: speed,
        states: "speed",
      });
      const calmed: number | undefined = end ? end.acceleration?.y : 0;
      if (final && calmed !== undefined)
        rows.push({ on: [[final[1], 1]], lower: calmed, upper: calmed, unit: fall });
    }
  }
  const wishes: IMassWishRow[] = wanted.flatMap(
    ({ second, height: told, lead, rank, weight }) => {
      const value: number | null = told ?? lead;
      return value === null
        ? []
        : [
            {
              on: [[2 * findMassKnot(spans, second), 1]],
              value,
              slack: 0,
              unit: length,
              rank,
              weight,
            },
          ];
    },
  );
  return { units, size: fall, rows, squares, wishes, pushes };
}
