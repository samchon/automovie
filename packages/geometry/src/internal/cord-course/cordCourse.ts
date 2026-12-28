import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import type { ICordCourse } from "./ICordCourse";
import { cordSection } from "./cordSection";

/** Range below which squared distances stay within finite binary64 without overflow. */
const SAFE_SLACK: number = 1e150;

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
  let radius: number = -Infinity;
  let thinnest: number = Infinity;
  for (let i: number = 0; i < whole.length; ++i) {
    const r: number = whole[i]!.radius;
    if (r > radius) radius = r;
    if (r < thinnest) thinnest = r;
  }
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
    thinnest,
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
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

function shellOf(solid: IAutoMoviePhysicalShape): IShell {
  if (solid.kind !== "hull" || solid.points.length === 0) {
    return {
      corners: [],
      size: 0,
      minX: Infinity,
      maxX: -Infinity,
      minY: Infinity,
      maxY: -Infinity,
      minZ: Infinity,
      maxZ: -Infinity,
    };
  }
  const place = preparePoint(solid.transform);
  const corners: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    solid.points.length,
  );
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < solid.points.length; ++i) {
    const p: IAutoMovieVector3 = place(solid.points[i]!);
    corners[i] = p;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const p0: IAutoMovieVector3 = corners[0]!;
  let size: number = 0;
  for (let i: number = 1; i < corners.length; ++i) {
    const p: IAutoMovieVector3 = corners[i]!;
    const d: number = hypotBinary64(p.x - p0.x, p.y - p0.y, p.z - p0.z);
    if (d > size) size = d;
  }
  return { corners, size, minX, maxX, minY, maxY, minZ, maxZ };
}

function withinDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  limit: number,
  limitSq: number,
  useSq: boolean,
): boolean {
  const dx: number = a.x - b.x;
  const dy: number = a.y - b.y;
  const dz: number = a.z - b.z;
  if (useSq) {
    const distSq: number = dx * dx + dy * dy + dz * dz;
    if (distSq < Infinity) return distSq <= limitSq;
  }
  return hypotBinary64(dx, dy, dz) <= limit;
}

function sharedOf(one: IShell, other: IShell): readonly IAutoMovieVector3[] {
  if (one.corners.length === 0 || other.corners.length === 0) return [];
  const slack: number = ROUNDING * Math.max(one.size, other.size);
  if (
    one.maxX + slack < other.minX ||
    other.maxX + slack < one.minX ||
    one.maxY + slack < other.minY ||
    other.maxY + slack < one.minY ||
    one.maxZ + slack < other.minZ ||
    other.maxZ + slack < one.minZ
  ) {
    return [];
  }
  const useSq: boolean = slack < SAFE_SLACK;
  const slackSq: number = slack * slack;
  const face: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < one.corners.length; ++i) {
    const corner: IAutoMovieVector3 = one.corners[i]!;
    for (let j: number = 0; j < other.corners.length; ++j) {
      if (withinDistance(corner, other.corners[j]!, slack, slackSq, useSq)) {
        face.push(corner);
        break;
      }
    }
  }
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
      const tol: number = ROUNDING * size;
      const useSq: boolean = tol < SAFE_SLACK;
      const tolSq: number = tol * tol;
      const rest = (
        face: readonly IAutoMovieVector3[],
      ): readonly IAutoMovieVector3[] =>
        corners.filter((corner: IAutoMovieVector3): boolean => {
          for (let j: number = 0; j < face.length; ++j) {
            if (withinDistance(corner, face[j]!, tol, tolSq, useSq)) return false;
          }
          return true;
        });
      if (before.length > 0)
        return between(before, after.length > 0 ? after : rest(before));
      if (after.length > 0) return between(rest(after), after);
      let lowY: number = Infinity;
      let highY: number = -Infinity;
      for (let i: number = 0; i < solid.points.length; ++i) {
        const y: number = solid.points[i]!.y;
        if (y < lowY) lowY = y;
        if (y > highY) highY = y;
      }
      const lowCorners: IAutoMovieVector3[] = [];
      const highCorners: IAutoMovieVector3[] = [];
      for (let i: number = 0; i < solid.points.length; ++i) {
        const y: number = solid.points[i]!.y;
        if (Math.abs(y - lowY) <= tol) lowCorners.push(corners[i]!);
        if (Math.abs(y - highY) <= tol) highCorners.push(corners[i]!);
      }
      const upright: IBar | null = between(lowCorners, highCorners);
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
  const tol: number = ROUNDING * size;
  const heights: Float64Array = new Float64Array(corners.length);
  for (let face: number = 0; face < faces.length; face += 4) {
    const ox: number = faces[face]!;
    const oy: number = faces[face + 1]!;
    const oz: number = faces[face + 2]!;
    let low: number = Infinity;
    let high: number = -Infinity;
    for (let i: number = 0; i < corners.length; ++i) {
      const c: IAutoMovieVector3 = corners[i]!;
      const h: number = ox * c.x + oy * c.y + oz * c.z;
      heights[i] = h;
      if (h < low) low = h;
      if (h > high) high = h;
    }
    if (high - low <= most) continue;
    const lowEnd: IAutoMovieVector3[] = [];
    const highEnd: IAutoMovieVector3[] = [];
    for (let i: number = 0; i < corners.length; ++i) {
      const h: number = heights[i]!;
      if (Math.abs(h - low) <= tol) lowEnd.push(corners[i]!);
      if (Math.abs(h - high) <= tol) highEnd.push(corners[i]!);
    }
    if (lowEnd.length < 3 || highEnd.length < 3) continue;
    most = high - low;
    ends = [lowEnd, highEnd];
  }
  return ends;
}

type IEnds = [readonly IAutoMovieVector3[], readonly IAutoMovieVector3[]];

/** Relative geometric tolerance for matching shared hull vertices and coplanar end faces. */
const ROUNDING: number = 1e-6;
