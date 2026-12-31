import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCard } from "../scalp-hair/IHumanHairCard";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import { strideHumanLashes } from "./strideHumanLashes";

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
 * picture shows no corner.
 *
 * @param lashes Lashes of one side, each in the axes of the rest skin.
 * @returns For each lash the card with its first strip, and the rails of the
 *   second one.
 */
export function layHumanLashCards(
  lashes: readonly IHumanLashRoot[],
): readonly { readonly card: IHumanHairCard; readonly crossed: Float64Array; readonly radius: number }[] {
  let wide: number = 0;
  const radii: number[] = [];
  const lines: readonly AutoMovieVector3Tuple[][] = lashes.map((
    { path, radius }: IHumanLashRoot,
  ): AutoMovieVector3Tuple[] => {
    wide += 2 * radius;
    radii.push(radius);
    return Array.from({ length: path.length / 3 }, (
      _: unknown,
      k: number,
    ): AutoMovieVector3Tuple =>
      [path[3 * k]!, path[3 * k + 1]!, path[3 * k + 2]!]);
  });
  const stations: number = lines[0]!.length;
  const rows: number[] = selectRows(stations, strideHumanLashes(lines, wide / 4));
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
      { length }: IHumanLashRoot,
      index: number,
    ): { card: IHumanHairCard; crossed: Float64Array; radius: number } => {
      const radius: number = radii[index]!;
      const line: readonly AutoMovieVector3Tuple[] = lines[index]!;
      const bend: AutoMovieVector3Tuple = square(line);
      const half: number = radius * (1 + PAD_SHARE);
      const rails: Float64Array = new Float64Array(6 * stations);
      const crossed: Float64Array = new Float64Array(6 * stations);
      line.forEach((at: AutoMovieVector3Tuple, k: number): void => {
        const way: AutoMovieVector3Tuple = unit(
          AutoMovieGeometrySolidVector.sub(line[Math.min(stations - 1, k + 1)]!, line[Math.max(0, k - 1)]!),
        );
        const inside: AutoMovieVector3Tuple = unit(AutoMovieGeometrySolidVector.cross(bend, way));
        const beside: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(way, inside);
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
        radius,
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

/** Axis a lash bends round. A straight one takes any axis square to it. */
function square(line: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple {
  const first: AutoMovieVector3Tuple = unit(AutoMovieGeometrySolidVector.sub(line[1]!, line[0]!));
  const axis: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    first,
    unit(AutoMovieGeometrySolidVector.sub(line.at(-1)!, line.at(-2)!)),
  );
  if (AutoMovieGeometrySolidVector.norm(axis) > 1e-6) return unit(axis);
  return unit(AutoMovieGeometrySolidVector.cross(first, Math.abs(first[0]) < 0.6 ? [1, 0, 0] : [0, 1, 0]));
}

/** Direction of a vector. One without length stays as it is. */
function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.unit(a) ?? a;
}

/** Proportional free space beside a lash in multiples of its radius. */
const PAD_SHARE: number = 0.3;
