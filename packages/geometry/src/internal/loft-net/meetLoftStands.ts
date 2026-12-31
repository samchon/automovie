import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";
import { liftLoftCrossing } from "./liftLoftCrossing";
import { walkOnStand } from "./walkOnStand";

type Vector = readonly [number, number, number];

/** Share of the finest cell to which the skins meet. ESTIMATE: a hundredth is the least that a landed vertex shows. */
const MET: number = 0.01;

/** Most steps. From within a cell or two each squares what is left, and a bent or shallow crossing takes more. */
const STEPS: number = 32;

/** Least volume that the normals span where the skins meet. ESTIMATE: under a degree and a half two skins run along each other and meet in no line. */
const SPANNED: number = 0.025;

/** Added to the square of each normal, so that a step stays bounded where the skins look the same way. At the least volume it halves the step. */
const DAMPED: number = SPANNED * SPANNED / 2;

/**
 * Find the place at which the skins of two or three parts meet, from one near it.
 *
 * Each step goes to where the tangent planes of the skins meet. Two skins meet along a
 * line, and the step then has no share along it. The closest place on every part is
 * walked to from the last one. On the way the skins can run along each other, so the steps
 * are damped and bounded there, and only the place that is found decides. A step that comes
 * no closer, as over an edge or a hollow, is halved until it does. Where skins that are joined
 * face each other, the place lies over them on the skin that fills the gap.
 *
 * @param joined Whether two of the parts are joined, by their numbers. A part that is taken from another fills no gap.
 * @param cells A cell of every part near the place.
 * @returns The place with the closest place of every part, or null where the skins run along
 *   each other or do not meet nearby.
 */
export function meetLoftStands({ stands, joined, cells, from, holds }: {
  readonly holds?: readonly number[] | undefined;
  /** Two or three parts. */
  readonly stands: readonly ILoftStand[];
  readonly joined: (one: number, other: number) => boolean;
  readonly cells: readonly number[];
  readonly from: Vector;
}): {
  readonly at: Vector;
  readonly places: readonly ILoftPlace[];
  /** Volume that the normals span, for two parts the sine between them. An error of a height moves the place by itself over this. */
  readonly volume: number;
  /** Way of the line in which two parts meet, along which nothing tells one place from the next. Null for three. */
  readonly line: Vector | null;
} | null {
  const near: number = MET *
    Math.min(...stands.map(({ part }) => part.solid.detail));
  let at: Vector = from;
  /** The closest place yet, the step from there, its length, and what is left there. */
  let last: {
    readonly at: Vector;
    readonly cells: readonly number[];
    readonly step: Vector;
    readonly stepLength: number;
    readonly left: number;
  } | null = null;
  let share: number = 1;
  for (let round: number = 0; round < STEPS; ++round) {
    const known: readonly number[] = last?.cells ?? cells;
    const places: ILoftPlace[] = stands.map((stand, i) =>
      walkOnStand(stand, known[i]!, at[0], at[1], at[2]),
    );
    const lift: number = liftLoftCrossing(stands, places, joined, holds);
    const left: number = places.reduce(
      (sum, { distance }) => sum + (distance - lift) * (distance - lift),
      0,
    );
    if (last && left >= last.left) {
      share /= 2;
      if (share * last.stepLength <= 1e-6 * near) return null;
      at = [
        last.at[0] + share * last.step[0],
        last.at[1] + share * last.step[1],
        last.at[2] + share * last.step[2],
      ];
      continue;
    }
    const [one, two, three] = places as [ILoftPlace, ILoftPlace, ILoftPlace | undefined];
    if (places.every(({ distance }) => Math.abs(distance - lift) <= near)) {
      const along: Vector = cross(one.normal, two.normal);
      const across: Vector = three?.normal ?? unit(along);
      const volume: number = Math.abs(inner(along, across));
      return volume < SPANNED
        ? null
        : { at, places, volume, line: three ? null : across };
    }
    // Damped least squares: the step is a sum of the normals, by the inverse of their products.
    const [d, e, f]: Vector = [
      one.distance - lift,
      two.distance - lift,
      three ? three.distance - lift : 0,
    ];
    const own: number = 1 + DAMPED;
    const p: number = inner(one.normal, two.normal);
    const q: number = three ? inner(one.normal, three.normal) : 0;
    const r: number = three ? inner(two.normal, three.normal) : 0;
    const size: number = own * own * own + 2 * p * q * r -
      own * (p * p +
      q * q +
      r * r);
    const [xy, xz, yz]: Vector = [
      q * r - own * p,
      p * r - own * q,
      p * q - own * r,
    ];
    const [a, b, c]: Vector = [
      ((own * own - r * r) * d + xy * e + xz * f) / size,
      (xy * d + (own * own - q * q) * e + yz * f) / size,
      (xz * d + yz * e + (own * own - p * p) * f) / size,
    ];
    const way = (i: 0 | 1 | 2): number => -(a * one.normal[i] +
      b * two.normal[i] +
      (three ? c * three.normal[i] : 0));
    const step: Vector = [way(0), way(1), way(2)];
    const stepLength: number = hypotBinary64(...step);
    if (stepLength <= 1e-6 * near) return null;
    last = { at, cells: places.map(({ cell }) => cell), step, stepLength, left };
    share =
      Math.min(1, FAR * Math.max(Math.abs(d), Math.abs(e), Math.abs(f)) / stepLength);
    at =
      [at[0] + share * step[0], at[1] + share * step[1], at[2] + share * step[2]];
  }
  return null;
}

/** Longest step, in the greatest distance from a skin; backtracking halves any step that overshoots. */
const FAR: number = 2;

const cross = ([a, b, c]: Vector, [x, y, z]: Vector): Vector => [
  b * z - c * y,
  c * x - a * z,
  a * y - b * x,
];

const inner = ([a, b, c]: Vector, [x, y, z]: Vector): number => a * x +
  b * y +
  c * z;

function unit(vector: Vector): Vector {
  const size: number = hypotBinary64(...vector) || 1;
  return [vector[0] / size, vector[1] / size, vector[2] / size];
}
