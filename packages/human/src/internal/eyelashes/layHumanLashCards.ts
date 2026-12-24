import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCard } from "../scalp-hair/IHumanHairCard";
import type { IHumanLashRoot } from "./IHumanLashRoot";

/**
 * Lay two crossed strips along every lash.
 *
 * Lashes that share one flat card have to share its plane. A lid bends and its
 * lashes lean apart, so a card of four missed the roots of some lashes by
 * millimetres, and seen along the lid it was on edge and showed nothing. A
 * strip of its own holds a lash at its root. The second strip, a quarter turn
 * round the lash, shows it from the sides where the first is on edge.
 *
 * The first strip lies square to the bend of its lash and the second in the
 * bend. A lash bends in a plane that points ahead, so a face from the front sees
 * the first strip and a face from the side the second one, each in the full
 * width of the lash. Both show one picture. The strips keep as few stations as hold the
 * lashes within their own width of their curve on average: a piece of length
 * `s` that turns by `a` leaves its arc by `s a / 8`.
 *
 * @param lashes Lashes of one side, each in the frame of its root.
 * @returns For each lash the card with its first strip, and the rails of the
 *   second one.
 */
export function layHumanLashCards(
  lashes: readonly IHumanLashRoot[],
): readonly { readonly card: IHumanHairCard; readonly crossed: Float64Array }[] {
  const stations: number = lashes[0]!.path.length / 3;
  const lines: readonly AutoMovieVector3Tuple[][] = lashes.map((
    { path }: IHumanLashRoot,
  ): AutoMovieVector3Tuple[] =>
    Array.from({ length: stations }, (
      _: unknown,
      k: number,
    ): AutoMovieVector3Tuple =>
      [path[3 * k]!, path[3 * k + 1]!, path[3 * k + 2]!]));
  const bent: number = lashes.reduce((
    sum: number,
    { length }: IHumanLashRoot,
    i: number,
  ): number =>
    sum + length * turn(lines[i]!), 0);
  const wide: number = lashes.reduce(
    (sum: number, { radius }: IHumanLashRoot): number => sum + 2 * radius,
    0,
  );
  const stride: number = Math.max(
    1,
    Math.min(
      stations - 1,
      Math.floor((stations - 1) * Math.sqrt(8 * wide / Math.max(1e-9, bent))),
    ),
  );
  const rows: number[] = [];
  for (let k: number = 0; k < stations - 1; k += stride) rows.push(k);
  rows.push(stations - 1);
  const along: Float64Array = Float64Array.from(
    { length: stations },
    (_: unknown, k: number): number => k / (stations - 1),
  );
  const paths: Float64Array = new Float64Array(3 * stations);
  along.forEach((place: number, k: number): void => {
    paths[3 * k + 1] = place;
  });

  return lashes.map(
    (
      { radius, length }: IHumanLashRoot,
      index: number,
    ): { card: IHumanHairCard; crossed: Float64Array } => {
      const line: readonly AutoMovieVector3Tuple[] = lines[index]!;
      const bend: AutoMovieVector3Tuple = square(line);
      const half: number = radius + PAD;
      const rails: Float64Array = new Float64Array(6 * stations);
      const crossed: Float64Array = new Float64Array(6 * stations);
      line.forEach((at: AutoMovieVector3Tuple, k: number): void => {
        const way: AutoMovieVector3Tuple = unit(
          sub(line[Math.min(stations - 1, k + 1)]!, line[Math.max(0, k - 1)]!),
        );
        const inside: AutoMovieVector3Tuple = unit(cross(bend, way));
        const beside: AutoMovieVector3Tuple = cross(way, inside);
        for (let axis: number = 0; axis < 3; ++axis) {
          rails[6 * k + axis] = at[axis]! - half * beside[axis]!;
          rails[6 * k + 3 + axis] = at[axis]! + half * beside[axis]!;
          crossed[6 * k + axis] = at[axis]! - half * inside[axis]!;
          crossed[6 * k + 3 + axis] = at[axis]! + half * inside[axis]!;
        }
      });
      return {
        card: {
          group: { members: [index], leader: index },
          columns: 2,
          rails,
          along,
          rows,
          paths,
          length,
          width: 2 * half,
        },
        crossed,
      };
    },
  );
}

/**
 * Angle a lash turns by from its root to its tip, radians.
 *
 * A straight piece has the direction of its middle, so the first and the last
 * one leave out half a piece at either end.
 */
function turn(line: readonly AutoMovieVector3Tuple[]): number {
  const first: AutoMovieVector3Tuple = sub(line[1]!, line[0]!);
  const last: AutoMovieVector3Tuple = sub(line.at(-1)!, line.at(-2)!);
  const between: number = Math.atan2(
    Math.hypot(...cross(first, last)),
    first[0] * last[0] + first[1] * last[1] + first[2] * last[2],
  );
  return between * (line.length - 1) / Math.max(1, line.length - 2);
}

/** Axis a lash bends round. A straight one takes any axis square to it. */
function square(line: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const first: AutoMovieVector3Tuple = unit(sub(line[1]!, line[0]!));
  const axis: AutoMovieVector3Tuple = cross(
    first,
    unit(sub(line.at(-1)!, line.at(-2)!)),
  );
  if (Math.hypot(...axis) > 1e-6) return unit(axis);
  return unit(cross(first, Math.abs(first[0]) < 0.6 ? [1, 0, 0] : [0, 1, 0]));
}

function sub(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const size: number = Math.hypot(...a) || 1;
  return [a[0] / size, a[1] / size, a[2] / size];
}

/** Free space beside a lash, about one radius over it, metres. */
const PAD: number = 0.0001;
