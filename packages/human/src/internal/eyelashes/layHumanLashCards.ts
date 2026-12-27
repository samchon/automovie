import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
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
 * lashes within a quarter of their own width of their curve on average, so that a near
 * picture shows no corner: a piece of length `s` that turns by `a` leaves its arc by
 * `s a / 8`, and the chosen stride is checked against the actual chords of the shafts.
 *
 * @param lashes Lashes of one side, each in the axes of the rest skin.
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
  let stride: number = Math.max(
    1,
    Math.min(
      stations - 1,
      Math.floor((stations - 1) * Math.sqrt(2 * wide / Math.max(1e-9, bent))),
    ),
  );
  let rows: number[] = selectRows(stations, stride);
  while (stride > 1 && chordGap(lines, rows) > wide / 4) {
    --stride;
    rows = selectRows(stations, stride);
  }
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
      const half: number = radius * (1 + PAD_SHARE);
      const rails: Float64Array = new Float64Array(6 * stations);
      const crossed: Float64Array = new Float64Array(6 * stations);
      line.forEach((at: AutoMovieVector3Tuple, k: number): void => {
        const way: AutoMovieVector3Tuple = unit(
          V.sub(line[Math.min(stations - 1, k + 1)]!, line[Math.max(0, k - 1)]!),
        );
        const inside: AutoMovieVector3Tuple = unit(V.cross(bend, way));
        const beside: AutoMovieVector3Tuple = V.cross(way, inside);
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

/** Kept station indices along a shaft for one stride, always ending at the tip. */
function selectRows(stations: number, stride: number): number[] {
  const rows: number[] = [];
  for (let k: number = 0; k < stations - 1; k += stride) rows.push(k);
  rows.push(stations - 1);
  return rows;
}

/** Sum over all shafts of each shaft's greatest distance to its kept chords. */
function chordGap(
  lines: readonly (readonly AutoMovieVector3Tuple[])[],
  rows: readonly number[],
): number {
  let total: number = 0;
  for (const line of lines) {
    let far: number = 0;
    for (let piece: number = 1; piece < rows.length; ++piece) {
      const from: number = rows[piece - 1]!;
      const to: number = rows[piece]!;
      if (to - from <= 1) continue;
      const a: AutoMovieVector3Tuple = line[from]!;
      const b: AutoMovieVector3Tuple = line[to]!;
      const wx: number = b[0] - a[0];
      const wy: number = b[1] - a[1];
      const wz: number = b[2] - a[2];
      const span: number = wx * wx + wy * wy + wz * wz;
      for (let k: number = from + 1; k < to; ++k) {
        const p: AutoMovieVector3Tuple = line[k]!;
        const t: number = span > 0
          ? AutoMovieGeometryMath.clamp(
              (wx * (p[0] - a[0]) + wy * (p[1] - a[1]) + wz * (p[2] - a[2])) / span,
              0,
              1,
            )
          : 0;
        const d: number = AutoMovieGeometryMath.hypot(
          p[0] - (a[0] + t * wx),
          p[1] - (a[1] + t * wy),
          p[2] - (a[2] + t * wz),
        );
        if (d > far) far = d;
      }
    }
    total += far;
  }
  return total;
}

/**
 * Angle a lash turns by from its root to its tip, radians.
 *
 * A straight piece has the direction of its middle, so the first and the last
 * one leave out half a piece at either end.
 */
function turn(line: readonly AutoMovieVector3Tuple[]): number {
  const first: AutoMovieVector3Tuple = V.sub(line[1]!, line[0]!);
  const last: AutoMovieVector3Tuple = V.sub(line.at(-1)!, line.at(-2)!);
  const between: number = AutoMovieGeometryMath.atan2(
    V.norm(V.cross(first, last)),
    V.dot(first, last),
  );
  return between * (line.length - 1) / Math.max(1, line.length - 2);
}

/** Axis a lash bends round. A straight one takes any axis square to it. */
function square(line: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const first: AutoMovieVector3Tuple = unit(V.sub(line[1]!, line[0]!));
  const axis: AutoMovieVector3Tuple = V.cross(
    first,
    unit(V.sub(line.at(-1)!, line.at(-2)!)),
  );
  if (V.norm(axis) > 1e-6) return unit(axis);
  return unit(V.cross(first, Math.abs(first[0]) < 0.6 ? [1, 0, 0] : [0, 1, 0]));
}

/** Direction of a vector. One without length stays as it is. */
function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return V.unit(a) ?? a;
}

/** Proportional free space beside a lash in multiples of its radius. */
const PAD_SHARE: number = 0.3;
