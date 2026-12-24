import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICordCourse } from "./ICordCourse";

/**
 * Read the centreline of a long part from its convex solids, in the axes in which they are placed.
 *
 * A bar runs along the `+Y` of its solid from the one end to the other. Solids that share
 * a face, as the sectors of a ring do, run from the middle of one shared face to the middle of
 * the next. Where one bar ends beside the begin of the next, as between two turns of a coil, the line
 * goes through the middle of both. It is closed where its last end is its first.
 *
 * @param solids The solids in the order in which they follow each other.
 * @returns `null` where a solid is no bar and shares no face with its neighbour.
 */
export function cordCourse(
  solids: readonly IAutoMoviePhysicalShape[],
): ICordCourse | null {
  const bars: readonly (IBar | null)[] = solids.map(barOf);
  const whole: readonly IBar[] = bars.filter((bar) => bar !== null);
  if (whole.length === 0 || whole.length < solids.length) return sectors(solids);
  const [first] = whole;
  const last: IBar = whole[whole.length - 1]!;
  const radius: number = Math.max(...whole.map((bar) => bar.radius));
  const closed: boolean = whole.length > 2 &&
    AutoMovieGeometryVector3.distance(first!.from, last.to) <= ROUNDING * radius;
  return {
    corners: [
      ...whole.map((bar, index) => index === 0 ? bar.from : middle([whole[index - 1]!.to, bar.from])),
      ...(closed ? [] : [last.to]),
    ],
    closed,
    radius,
    flat: whole.length === 1 ? first!.flat : null,
  };
}

/** A straight solid with its axis. */
interface IBar {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly radius: number;
  readonly flat: ICordCourse.IFlat | null;
}

/** Read a solid that runs along its own `+Y`, or `null` for another one. */
function barOf(solid: IAutoMoviePhysicalShape): IBar | null {
  const place = AutoMovieGeometryRigidTransform.preparePoint(solid.transform);
  const bar = (
    low: number,
    high: number,
    radius: number,
    flat: ICordCourse.IFlat | null = null,
  ): IBar => ({ from: place({ x: 0, y: low, z: 0 }), to: place({ x: 0, y: high, z: 0 }), radius, flat });
  switch (solid.kind) {
    case "sphere":
      return null;
    case "capsule":
      return bar(-solid.halfLength, solid.halfLength, solid.radius);
    case "box": {
      const { x, y, z } = solid.halfExtents;
      const ratio: number = Math.max(x, z) / Math.min(x, z);
      return bar(
        -y,
        y,
        Math.sqrt((4 * x * z) / Math.PI),
        ratio <= 1 + ROUNDING
          ? null
          : {
              out: AutoMovieGeometryQuaternion.rotateVector(
                solid.transform.rotation,
                x > z ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 },
              ),
              ratio,
            },
      );
    }
    case "hull": {
      const heights: readonly number[] = solid.points.map(({ y }) => y);
      const [low, high] = [Math.min(...heights), Math.max(...heights)];
      const slack: number = ROUNDING * (high - low);
      const ends: readonly IAutoMovieVector3[] = [low, high].map((end) =>
        middle(solid.points.filter(({ y }) => Math.abs(y - end) <= slack)));
      const radius: number = Math.max(...solid.points.map(({ x, z }) => Math.hypot(x, z)));
      return ends.every(({ x, z }) => Math.hypot(x, z) <= ROUNDING * radius)
        ? bar(low, high, radius)
        : null;
    }
  }
}

/** Read solids that stand face on face, or `null` where two neighbours share none. */
function sectors(
  solids: readonly IAutoMoviePhysicalShape[],
): ICordCourse | null {
  const hulls: readonly IAutoMoviePhysicalShapeHull[] = solids.filter((solid) => solid.kind === "hull");
  if (hulls.length < 2 || hulls.length < solids.length) return null;
  const shells: readonly (readonly IAutoMovieVector3[])[] = hulls.map((hull) =>
    hull.points.map(AutoMovieGeometryRigidTransform.preparePoint(hull.transform)));
  const size: number = Math.max(...shells.map((points) =>
    AutoMovieGeometryVector3.distance(points[0]!, points[points.length - 1]!)));
  const near = (point: IAutoMovieVector3, others: readonly IAutoMovieVector3[]): boolean =>
    others.some((other) => AutoMovieGeometryVector3.distance(point, other) <= ROUNDING * size);
  const shared = (one: number, other: number): readonly IAutoMovieVector3[] =>
    shells[one]!.filter((point) => near(point, shells[other]!));
  const inner: readonly (readonly IAutoMovieVector3[])[] = shells.slice(1).map((_, index) =>
    shared(index, index + 1));
  const last: number = shells.length - 1;
  const seam: readonly IAutoMovieVector3[] = last > 1 ? shared(last, 0) : [];
  const closed: boolean = seam.length > 2;
  const faces: readonly (readonly IAutoMovieVector3[])[] = closed
    ? [seam, ...inner]
    : [
        shells[0]!.filter((point) => !near(point, inner[0]!)),
        ...inner,
        shells[last]!.filter((point) => !near(point, inner[last - 1]!)),
      ];
  if (faces.some((face) => face.length < 3)) return null;
  const corners: readonly IAutoMovieVector3[] = faces.map(middle);
  return {
    corners,
    closed,
    radius: Math.max(...faces[0]!.map((point) => AutoMovieGeometryVector3.distance(point, corners[0]!))),
    flat: null,
  };
}

/** The mean of some points. */
function middle(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(
    points.reduce(AutoMovieGeometryVector3.add, { x: 0, y: 0, z: 0 }),
    1 / points.length,
  );
}

/** The share of a length that counts as rounding. */
const ROUNDING: number = 1e-6;
