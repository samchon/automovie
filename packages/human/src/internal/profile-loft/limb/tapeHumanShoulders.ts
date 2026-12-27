import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { tapeHumanPoints } from "./tapeHumanPoints";
import { topHumanSkin } from "./topHumanSkin";

/**
 * Tape from shoulder point to shoulder point over the back neck point, as a tailor
 * takes it (ISO 8559-1 5.4.3). A shoulder point lies on the skin straight over the
 * acromion. The tape is pulled tight, so it spans the hollows.
 *
 * @param trunk Sketches of the trunk, whose first points lie on the midline of the back.
 * @param arm Sketches of the left arm. The right one reflects it.
 * @param acromion The left acromion, in millimetres left and forward.
 * @param height Height of the back neck point in millimetres.
 */
export function tapeHumanShoulders(
  trunk: readonly (readonly AutoMovieVector3Tuple[])[], arm: readonly (readonly AutoMovieVector3Tuple[])[],
  acromion: readonly [left: number, forward: number], height: number,
): number {
  const nape: number = napeOf(
    trunk.map((row) => row[0]!),
    height,
  );
  const [side, forward]: readonly [number, number] = acromion;
  const [rise, run]: [number, number] = [
    (topHumanSkin([trunk, arm], acromion) ?? height) - height,
    forward - nape,
  ];
  const reach: number = AutoMovieGeometryMath.hypot(rise, run) || 1;
  /** From the back neck point towards the shoulder points, and out of the plane that holds all three. */
  const along = ([, y, z]: AutoMovieVector3Tuple): number => ((y -
    height) * rise +
    (z -
    nape) * run) /
    reach;
  const off = ([, y, z]: AutoMovieVector3Tuple): number => ((z -
    nape) * rise -
    (y -
    height) * run) /
    reach;
  const points: (readonly [number, number])[] = [
    [-side, reach],
    [side, reach],
    [0, 0],
  ];
  const cross = (
    from: AutoMovieVector3Tuple,
    to: AutoMovieVector3Tuple,
  ): void => {
    const [a, b]: [number, number] = [off(from), off(to)];
    if ((a < 0) === (b < 0)) return;
    const share: number = a / (a - b);
    const [x, way]: [number, number] = [
      from[0] + share * (to[0] - from[0]),
      along(from) + share * (along(to) - along(from)),
    ];
    // Skin beside the shoulder points or before them does not lie under the tape.
    if (Math.abs(x) < side && way < reach) points.push([x, way], [-x, way]);
  };
  for (const rows of [trunk, arm]) rows.forEach((row, i) => row.forEach((
    point,
    k,
  ) => {
    cross(point, row[(k + 1) % row.length]!);
    if (i > 0) cross(rows[i - 1]![k]!, point);
  }));
  // The section closes along the straight line between the shoulder points.
  return tapeHumanPoints(points) - 2 * side;
}

/** Hindmost skin of the midline at a height. Beyond its ends the nearest point stands. */
function napeOf(
  back: readonly AutoMovieVector3Tuple[],
  height: number,
): number {
  const met: number[] = back.slice(1).flatMap(([, y, z], i) => {
    const [, low, from]: AutoMovieVector3Tuple = back[i]!;
    return (low < height) === (y < height)
      ? []
      : [from + (z - from) * (height - low) / (y - low)];
  });
  return met.length
    ? Math.min(...met)
    : back.reduce((near, one) => (Math.abs(one[1] - height) < Math.abs(near[1] - height) ? one : near))[2];
}
