import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryMath as Math3 } from "../../math/algebra/AutoMovieGeometryMath";
import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { cutBelow } from "./cutBelow";
import { measureBelow } from "./measureBelow";

/** Degrees between two rows of the table over the tilt. */
const STEP: number = 5;

/** Halvings of the height of a room, after which a metre is known to a billionth. */
const HALVINGS: number = 30;

/**
 * Prepare the room inside a vessel for what lies in it.
 *
 * What lies in it is the part of the room below a plane. No flow is solved: how full the room is, is
 * stated, and the plane stands where that share fits below it.
 */
export function fillVessel({
  positions,
  indices,
}: AutoMovieGeometryVesselContents.IProps): AutoMovieGeometryVesselContents.IPrepared {
  const plain: readonly number[] = Array.from(indices).flatMap((point) => [
    positions[3 * point]!,
    positions[3 * point + 1]!,
    positions[3 * point + 2]!,
  ]);
  const signed: number = measureBelow(plain, UP, spanOf(plain, UP)[1]);
  const volume: number = Math.abs(signed);
  // A room that is stated by the faces of its vessel is seen from inside.
  const triangles: readonly number[] =
    signed >= 0
      ? plain
      : plain.map((_, at) => plain[at - (at % 9) + FLIPPED[at % 9]!]!);

  function surface({
    up,
    share,
    repose = 0,
  }: AutoMovieGeometryVesselContents.IFilling): AutoMovieGeometryVesselContents.ISurface {
    const normal: readonly number[] = leanFrom(up, repose);
    let [low, high]: readonly [number, number] = spanOf(triangles, normal);
    const wanted: number = Math.min(1, Math.max(0, share)) * volume;
    if (wanted === 0) high = low;
    if (wanted === volume) low = high;
    for (let turn: number = 0; turn < HALVINGS; ++turn) {
      const middle: number = (low + high) / 2;
      if (measureBelow(triangles, normal, middle) < wanted) low = middle;
      else high = middle;
    }
    const [x, y, z]: readonly number[] = normal;
    return { normal: { x: x!, y: y!, z: z! }, height: (low + high) / 2 };
  }

  function holds(up: IAutoMovieVector3, lip: IAutoMovieVector3): number {
    const normal: readonly number[] = [up.x, up.y, up.z];
    const height: number = up.x * lip.x + up.y * lip.y + up.z * lip.z;
    return volume === 0
      ? 0
      : Math.max(0, Math.min(1, measureBelow(triangles, normal, height) / volume));
  }

  return {
    volume,
    surface,
    holds,
    cut: ({ normal: { x, y, z }, height }) =>
      cutBelow(triangles, [x, y, z], height),
    tilts: (about, lip) => {
      const rows: readonly number[] = Array.from(
        { length: 180 / STEP + 1 },
        (_, row) => {
          const angle: number = Math3.radians(row * STEP);
          // The turn of the vessel turns what is up the other way in its own axes.
          const [sine, cosine] = [Math3.sin(angle), Math3.cos(angle)];
          const along: number = about.y * (1 - cosine);
          return holds(
            {
              x: about.x * along + sine * about.z,
              y: about.y * along + cosine,
              z: about.z * along - sine * about.x,
            },
            lip,
          );
        },
      );
      return (share) => {
        const row: number = rows.findIndex((held) => held < share);
        if (row === 0) return 0;
        if (row < 0) return 180;
        const [before, after]: readonly number[] = [rows[row - 1]!, rows[row]!];
        return STEP * (row - 1 + (before! - share) / (before! - after!));
      };
    },
  };
}

const UP: readonly number[] = [0, 1, 0];

/** The corners of a triangle in the other order. */
const FLIPPED: readonly number[] = [0, 1, 2, 6, 7, 8, 3, 4, 5];

/** The least and the greatest height of corners along a normal. */
function spanOf(
  triangles: readonly number[],
  [nx, ny, nz]: readonly number[],
): readonly [number, number] {
  let [low, high]: [number, number] = [Infinity, -Infinity];
  for (let at: number = 0; at < triangles.length; at += 3) {
    const height: number =
      nx! * triangles[at]! + ny! * triangles[at + 1]! + nz! * triangles[at + 2]!;
    low = Math.min(low, height);
    high = Math.max(high, height);
  }
  return low <= high ? [low, high] : [0, 0];
}

/**
 * Lean what is up toward the Y axis of the vessel by the angle at which a heap still stands. Grain keeps
 * its surface in the vessel up to that angle, and a liquid, whose angle is 0, lies level at once.
 */
function leanFrom({ x, y, z }: IAutoMovieVector3, repose: number): readonly number[] {
  const tilt: number = Math3.acos(Math.min(1, Math.max(-1, y)));
  const rest: number = Math3.radians(repose);
  const sine: number = Math3.sin(tilt);
  if (rest <= 0 || sine === 0) return [x, y, z];
  if (tilt <= rest) return UP;
  const [own, other]: readonly number[] = [
    Math3.sin(tilt - rest) / sine,
    Math3.sin(rest) / sine,
  ];
  return [own! * x, own! * y + other!, own! * z];
}
