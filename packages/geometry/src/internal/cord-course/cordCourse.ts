import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { ICordCourse } from "./ICordCourse";
import { cordSection } from "./cordSection";

/**
 * Extract the centreline and cross-sectional properties of a slender chain of convex solids
 * in the frame in which they are placed.
 *
 * Capsules and boxes run along their local `+Y` axis. Adjacent convex hulls connect through
 * their shared face; isolated hulls run along local `+Y` when round there, otherwise between
 * their two farthest parallel face planes. When the final endpoint meets the first within
 * `ROUNDING * radius` across at least 3 solids, the course is closed.
 *
 * @param solids Ordered convex solids along the chain.
 * @returns `null` if `solids` is empty or any solid cannot be read as a bar.
 */
export function cordCourse(
  solids: readonly IAutoMoviePhysicalShape[],
): ICordCourse | null {
  if (solids.length === 0) return null;
  const last: number = solids.length - 1;
  const ends: readonly IShell[] = solids.map(shellOf);
  const shared: readonly (readonly IAutoMovieVector3[])[] = ends.map(
    (shell: IShell, index: number): readonly IAutoMovieVector3[] =>
      index < last || last > 1
        ? sharedOf(shell, ends[(index + 1) % ends.length]!)
        : [],
  );
  const bars: readonly (IBar | null)[] = solids.map(
    (solid: IAutoMoviePhysicalShape, index: number): IBar | null =>
      barOf(
        solid,
        ends[index]!,
        shared[(index + last) % ends.length]!,
        shared[index]!,
      ),
  );
  const whole: readonly IBar[] = bars.filter(
    (bar: IBar | null): bar is IBar => bar !== null,
  );
  if (whole.length === 0 || whole.length < solids.length) return null;
  const { from } = whole[0]!;
  const { to } = whole[last]!;
  const radius: number = Math.max(
    ...whole.map((bar: IBar): number => bar.radius),
  );
  const closed: boolean =
    last > 1 &&
      AutoMovieGeometryVector3.distance(from, to) <= ROUNDING * radius;
  const sides: ICordCourse.ISide[] = [];
  for (const { flat } of whole) {
    if (flat === null) break;
    const before: IAutoMovieVector3 = sides[sides.length - 1]?.out ?? flat.out;
    sides.push(
      AutoMovieGeometryVector3.dot(before, flat.out) < 0
        ? { ...flat, out: AutoMovieGeometryVector3.scale(flat.out, -1) }
        : flat,
    );
  }
  return {
    corners: [
      ...whole.map((bar: IBar, index: number): IAutoMovieVector3 =>
        index === 0
          ? bar.from
          : AutoMovieGeometryVector3.mean([whole[index - 1]!.to, bar.from]),
      ),
      ...(closed ? [] : [to]),
    ],
    closed,
    radius,
    thinnest: Math.min(...whole.map((bar: IBar): number => bar.radius)),
    flat: sides.length === whole.length ? sides : null,
  };
}

interface IBar {
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly radius: number;
  readonly flat: ICordCourse.ISide | null;
}

interface IShell {
  readonly corners: readonly IAutoMovieVector3[];
  readonly size: number;
}

function shellOf(solid: IAutoMoviePhysicalShape): IShell {
  const corners: readonly IAutoMovieVector3[] =
    solid.kind === "hull"
      ? solid.points.map(preparePoint(solid.transform))
      : [];
  return {
    corners,
    size: Math.max(
      0,
      ...corners.map((corner: IAutoMovieVector3): number =>
        AutoMovieGeometryVector3.distance(corner, corners[0]!),
      ),
    ),
  };
}

function sharedOf(one: IShell, other: IShell): readonly IAutoMovieVector3[] {
  const slack: number = ROUNDING * Math.max(one.size, other.size);
  const face: readonly IAutoMovieVector3[] = one.corners.filter(
    (corner: IAutoMovieVector3): boolean =>
      other.corners.some(
        (near: IAutoMovieVector3): boolean =>
          AutoMovieGeometryVector3.distance(corner, near) <= slack,
      ),
  );
  return face.length < 3 ? [] : face;
}

function barOf(
  solid: IAutoMoviePhysicalShape,
  shell: IShell,
  before: readonly IAutoMovieVector3[],
  after: readonly IAutoMovieVector3[],
): IBar | null {
  const place = preparePoint(solid.transform);
  const bar = (
    half: number,
    radius: number,
    flat: ICordCourse.ISide | null = null,
  ): IBar => ({
    from: place({ x: 0, y: -half, z: 0 }),
    to: place({ x: 0, y: half, z: 0 }),
    radius,
    flat,
  });
  switch (solid.kind) {
    case "sphere":
      return null;
    case "capsule":
      return bar(solid.halfLength, solid.radius);
    case "box": {
      const { x, y, z } = solid.halfExtents;
      const ratio: number = Math.max(x, z) / Math.min(x, z);
      return bar(
        y,
        Math.sqrt((4 * x * z) / Math.PI),
        ratio <= 1 + ROUNDING
          ? null
          : {
              out: AutoMovieGeometryQuaternion.rotateVector(
                solid.transform.rotation,
                x > z ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 },
              ),
              thickness: 2 * Math.min(x, z),
              stiffer: ratio * ratio,
            },
      );
    }
    case "hull": {
      const { corners, size }: IShell = shell;
      const rest = (
        face: readonly IAutoMovieVector3[],
      ): readonly IAutoMovieVector3[] =>
        corners.filter((corner: IAutoMovieVector3): boolean =>
          face.every(
            (other: IAutoMovieVector3): boolean =>
              AutoMovieGeometryVector3.distance(corner, other) >
              ROUNDING * size,
          ),
        );
      if (before.length > 0)
        return between(before, after.length > 0 ? after : rest(before));
      if (after.length > 0) return between(rest(after), after);
      const heights: readonly number[] = solid.points.map(
        ({ y }: IAutoMovieVector3): number => y,
      );
      const at = (end: number): readonly IAutoMovieVector3[] =>
        corners.filter(
          (_: IAutoMovieVector3, index: number): boolean =>
            Math.abs(heights[index]! - end) <= ROUNDING * size,
        );
      const upright: IBar | null = between(
        at(Math.min(...heights)),
        at(Math.max(...heights)),
      );
      return upright?.flat === null
        ? upright
        : between(...farthest(solid, corners, size));
    }
  }
}

function between(
  first: readonly IAutoMovieVector3[],
  second: readonly IAutoMovieVector3[],
): IBar | null {
  if (first.length < 3 || second.length < 3) return null;
  const from: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(first);
  const to: IAutoMovieVector3 = AutoMovieGeometryVector3.mean(second);
  const section = cordSection(
    first,
    AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(to, from),
    ),
  );
  return section === null ? null : { from, to, ...section };
}

function farthest(
  solid: IAutoMoviePhysicalShapeHull,
  corners: readonly IAutoMovieVector3[],
  size: number,
): IEnds {
  const { faces } = prepareSeparationCore(solid);
  let ends: IEnds = [[], []];
  let most: number = 0;
  for (let face: number = 0; face < faces.length; face += 4) {
    const out: IAutoMovieVector3 = {
      x: faces[face]!,
      y: faces[face + 1]!,
      z: faces[face + 2]!,
    };
    const heights: readonly number[] = corners.map(
      (corner: IAutoMovieVector3): number =>
        AutoMovieGeometryVector3.dot(out, corner),
    );
    const low: number = Math.min(...heights);
    const high: number = Math.max(...heights);
    if (high - low <= most) continue;
    const at = (end: number): readonly IAutoMovieVector3[] =>
      corners.filter(
        (_: IAutoMovieVector3, index: number): boolean =>
          Math.abs(heights[index]! - end) <= ROUNDING * size,
      );
    const own: IEnds = [at(low), at(high)];
    if (
      own.some((one: readonly IAutoMovieVector3[]): boolean => one.length < 3)
    )
      continue;
    most = high - low;
    ends = own;
  }
  return ends;
}

type IEnds = [readonly IAutoMovieVector3[], readonly IAutoMovieVector3[]];

/** Relative geometric tolerance for matching shared hull vertices and coplanar end faces. */
const ROUNDING: number = 1e-6;
