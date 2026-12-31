import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanHairTie,
} from "@automovie/interface";

import { HUMAN_HAIR_WAYS } from "./HUMAN_HAIR_WAYS";
import type { IHumanHairGuide } from "./IHumanHairGuide";
import { aimHumanScalpPoint } from "./aimHumanScalpPoint";
import { partHumanHairDesign } from "./partHumanHairDesign";

/**
 * Bring the locks of a style to one head and one length.
 *
 * A lock's points become unit directions with a distance off the skin, sampled
 * at even angles, so that locks of different points can be blended. A gathered
 * lock ends its way at the tie.
 *
 * @param design Style.
 * @param parts Directions of its parts.
 * @param length Length that the style's shares refer to, metres.
 */
export function prepareHumanHairGuides(
  design: IAutoMovieHumanHairDesign,
  parts: readonly (readonly AutoMovieVector3Tuple[])[],
  length: number,
): IHumanHairGuide[] {
  const ties: Map<string, number> = new Map();
  design.ties.forEach(({ name }, index: number): void => {
    if (!ties.has(name)) ties.set(name, index);
  });
  const place = (
    lock: IAutoMovieHumanHairLock,
    mirror: 1 | -1,
  ): IHumanHairGuide => {
    const tie: number = lock.tie === null ? -1 : ties.get(lock.tie) ?? -1;
    const root: AutoMovieVector3Tuple = aimHumanScalpPoint(lock.root, mirror);
    const points: { readonly at: AutoMovieVector3Tuple; readonly off: number }[] = [
      { at: root, off: 0 },
      ...lock.path.map((point) => ({ at: aimHumanScalpPoint(point, mirror), off: point.off / 1000 })),
    ];
    if (tie !== -1) {
      const { place: end, off }: IAutoMovieHumanHairTie = design.ties[tie]!;
      // A tie beside the midline has a twin on the other side.
      points.push({
        at: aimHumanScalpPoint(
          end,
          end.bearing * lock.root.bearing < 0 ? -mirror as 1 | -1 : mirror,
        ),
        off: off / 1000,
      });
    }
    // The root's distance is the first point's: the rise lifts the hair to it.
    if (points.length > 1) points[0] = { at: root, off: points[1]!.off };
    return {
      root: Float64Array.from(root),
      ways: sample(points),
      length: lock.length * length,
      rise: lock.rise * Math.PI / 180,
      hold: lock.hold,
      turn: lock.turn * Math.PI / 180,
      width: lock.width / 1000,
      gather: lock.gather,
      stagger: lock.stagger,
      weight: lock.weight,
      tie,
      rope: lock.rope,
      row: lock.row,
      sides: parts.map((line: readonly AutoMovieVector3Tuple[]): number =>
        partHumanHairDesign(line, root),
      ),
    };
  };
  return design.locks.flatMap(
    (lock: IAutoMovieHumanHairLock): IHumanHairGuide[] =>
      lock.side === "both"
        ? [place(lock, 1), place(lock, -1)]
        : [place(lock, 1)],
  );
}

/** Read a line of directions at even angles, on the curve through its points. */
function sample(
  points: readonly { readonly at: AutoMovieVector3Tuple; readonly off: number }[],
): Float64Array {
  const last: number = points.length - 1;
  const arcs: number[] = [0];
  for (let i: number = 1; i <= last; ++i) {
    const a: AutoMovieVector3Tuple = points[i - 1]!.at;
    const b: AutoMovieVector3Tuple = points[i]!.at;
    arcs.push(
      arcs[i - 1]! + Math.max(1e-6, 2 * AutoMovieGeometryMath.asin(Math.min(1, AutoMovieGeometryMath.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2))),
    );
  }
  const ways: Float64Array = new Float64Array(4 * HUMAN_HAIR_WAYS);
  let i: number = 1;
  for (let k: number = 0; k < HUMAN_HAIR_WAYS; ++k) {
    const arc: number = arcs[last]! * k / (HUMAN_HAIR_WAYS - 1);
    while (i < last && arcs[i]! < arc) ++i;
    const t: number = last === 0
      ? 0
      : Math.min(1, (arc - arcs[i - 1]!) / (arcs[i]! - arcs[i - 1]!));
    const read = (j: number, axis: number): number => {
      const point: (typeof points)[number] = points[Math.min(
        last,
        Math.max(0, j),
      )]!;
      return axis === 3 ? point.off : point.at[axis]!;
    };
    for (let axis: number = 0; axis < 4; ++axis) {
      const [p, a, b, q]: number[] = [
        read(i - 2, axis),
        read(i - 1, axis),
        read(i, axis),
        read(i + 1, axis),
      ];
      ways[4 * k +
        axis] =
        a! + 0.5 * t * (b! - p! +
        t * (2 * p! - 5 * a! + 4 * b! - q! +
        t * (3 * (a! -
        b!) + q! -
        p!)));
    }
    const size: number = AutoMovieGeometryMath.hypot(ways[4 * k]!, ways[4 * k + 1]!, ways[4 * k + 2]!) ||
      1;
    for (let axis: number = 0; axis < 3; ++axis) ways[4 * k + axis]! /= size;
    ways[4 * k + 3] = Math.max(0, ways[4 * k + 3]!);
  }
  return ways;
}
