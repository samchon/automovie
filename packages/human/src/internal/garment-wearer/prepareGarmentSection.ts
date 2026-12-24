import {
  AutoMovieGeometryResultOperations,
  AutoMovieGeometryPlanarGeometry as Planar,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentSection,
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { garmentLeftAxis } from "./garmentLeftAxis";
import { garmentWearerRows } from "./garmentWearerRows";
import { prepareGarmentSectionRanges } from "./prepareGarmentSectionRanges";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/**
 * Own one pose's physical rows and its selected triangles. A cut stands across
 * the segment whose joint is nearest to its centre.
 */
export function prepareGarmentSection(
  wearer: IAutoMovieGarmentWearer,
): Reader {
  const { indices, accepts } = wearer;
  if (indices.length % 3 || wearer.positions.length % 3)
    return (center) => refuseGarmentWearer("center", center, "Invalid measurement frame or triangle layout.");
  const joints: IAutoMovieGarmentWearer["joints"] = structuredClone(wearer.joints);
  const pairs: IAutoMovieGarmentWearer["pairs"] = structuredClone(wearer.pairs);
  const segments: ISegment[] = [];
  for (const [name, rotation] of Object.entries(wearer.orientation ?? {})) {
    if (!rotation) continue;
    if (!(Math.abs(Q.dot(rotation, rotation) - 1) <= 16 * Number.EPSILON)) {
      const invalid = { ...rotation };
      return () => refuseGarmentWearer(
        `orientation.${name}`,
        { ...invalid },
        "Expected a unit segment rotation.",
      );
    }
    segments.push({
      joint: joints[name],
      frame: turn(rotation),
    });
  }
  /** The axes of a cut at a centre. */
  function frameAt(
    center: IAutoMovieVector3,
  ): IAutoMovieResult<IFrame, IAutoMovieGeometryError, null> {
    let found: ISegment | undefined;
    let least: number = Infinity;
    for (const segment of segments) {
      const far: number = segment.joint
        ? V.distance(segment.joint, center)
        : Infinity;
      if (found && far >= least) continue;
      found = segment;
      least = far;
    }
    if (found) return { success: true, value: found.frame };
    const axis = garmentLeftAxis({ joints, ...(pairs && { pairs }) }, center);
    if (!axis.success) return axis;
    const left: IAutoMovieVector3 = axis.value;
    return {
      success: true,
      value: {
        left,
        up: { x: 0, y: 1, z: 0 },
        front: { x: -left.z, y: 0, z: left.x },
      },
    };
  }
  const positions = Float64Array.from(wearer.positions);
  const count: number = positions.length / 3;
  const active: Uint8Array | undefined = accepts && new Uint8Array(count);
  if (active) for (let i = 0; i < count; ++i) if (accepts!(i)) active[i] = 1;
  let rows: Uint32Array | undefined;
  try {
    rows = garmentWearerRows({ positions, physicalVertices: wearer.physicalVertices },
      active && ((i: number): boolean => active[i] === 1));
  } catch (error) {
    return (center) => refuseGarmentWearer(
      "physicalVertices",
      center,
      String(error),
    );
  }
  const selected = new Uint32Array(indices.length);
  let length: number = 0;
  for (let i = 0; i < indices.length; i += 3) {
    let keep: boolean = true;
    for (let j = 0; j < 3; ++j) {
      const vertex: number = indices[i + j]!;
      if (!Number.isInteger(vertex) || vertex < 0 || vertex >= count)
        return () => refuseGarmentWearer("indices", i + j, "Invalid triangle vertex.");
      const row: number = rows?.[vertex] ?? vertex;
      selected[length + j] = row;
      if (active && !active[row]) keep = false;
    }
    if (!keep) continue;
    length += 3;
  }
  // Every cut across one segment reads the same index of the skin's heights.
  const ranges = new Map<string, ReturnType<typeof prepareGarmentSectionRanges>>();
  return (center) => {
    const frame = frameAt(center);
    if (!frame.success) return frame;
    const { up, left, front } = frame.value;
    const key: string = `${up.x},${up.y},${up.z}`;
    let read = ranges.get(key);
    if (!read) {
      read = prepareGarmentSectionRanges(positions, selected.subarray(0, length), up);
      ranges.set(key, read);
    }
    return cut(positions, read(center), center, up, left, front);
  };
}

interface IFrame {
  readonly left: IAutoMovieVector3;
  readonly up: IAutoMovieVector3;
  readonly front: IAutoMovieVector3;
}

interface ISegment {
  readonly joint: IAutoMovieVector3 | undefined;
  readonly frame: IFrame;
}

/** The native axes of the skin, turned. */
function turn(rotation: IAutoMovieQuaternion): IFrame {
  return {
    left: Q.rotateVector(rotation, { x: 0, y: 0, z: -1 }),
    up: Q.rotateVector(rotation, { x: 0, y: 1, z: 0 }),
    front: Q.rotateVector(rotation, { x: 1, y: 0, z: 0 }),
  };
}

function refuseGarmentWearer(
  path: string,
  value: unknown,
  reason: string,
): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
  return refuseGeometry("measurement", reason, {
    path,
    value,
    expected: "A single indexed wearer generation with an identifiable torso section.",
    fix: "Check the skin generation, pose revision, selected region and measurement level.",
  });
}

interface ISection extends IAutoMovieGarmentSection {
  readonly points: readonly IAutoMovieVector2[];
  readonly edges: readonly [number, number][];
  readonly left: IAutoMovieVector3;
  readonly front: IAutoMovieVector3;
  readonly up: IAutoMovieVector3;
  readonly winding: "cw" | "ccw";
}

type Section = IAutoMovieResult<ISection, IAutoMovieGeometryError, null>;

type Reader = (center: IAutoMovieVector3) => Section;

/** Intersect only candidate spans, preserving the input triangle order. */
function cut(
  positions: Float64Array,
  ranges: readonly Uint32Array[],
  center: IAutoMovieVector3,
  up: IAutoMovieVector3,
  left: IAutoMovieVector3,
  front: IAutoMovieVector3,
): Section {
  const heights = new Map<number, number>();
  function height(i: number): number {
    const prior = heights.get(i);
    if (prior !== undefined) return prior;
    const h: number = up.x * (positions[3 * i]! -
      center.x) + up.y * (positions[3 * i + 1]! -
      center.y) +
      up.z * (positions[3 * i + 2]! - center.z);
    heights.set(i, h);
    return h;
  }
  const points: IAutoMovieVector2[] = [];
  const sources: [number, number][] = [];
  const neighbors: number[][] = [];
  const lookup: Map<string,number> = new Map();
  function hit(a: number, b: number): number {
    // At the lower endpoint every incident edge hits the same physical
    // vertex. Inside an edge, both endpoints must agree across the seam.
    const low: number = height(a);
    const key: string = low === 0 ? String(a) : a + ":" + b;
    const prior: number | undefined = lookup.get(key);
    if (prior !== undefined) return prior;
    const u: number = -low / (height(b) - low);
    const x: number = positions[a *
      3]! + u * (positions[b *
      3]! -
      positions[a *
      3]!) -
      center.x;
    const y: number = positions[a * 3 +
      1]! + u * (positions[b * 3 +
      1]! -
      positions[a * 3 +
      1]!) -
      center.y;
    const z: number = positions[a * 3 +
      2]! + u * (positions[b * 3 +
      2]! -
      positions[a * 3 +
      2]!) -
      center.z;
    const id: number = points.length;
    lookup.set(key, id);
    sources.push(low === 0 ? [a, a] : [a, b]);
    points.push({
      x: left.x * x + left.y * y + left.z * z,
      y: front.x * x + front.y * y + front.z * z,
    });
    neighbors.push([]);
    return id;
  }
  const cuts: number[] = [];
  for (const indices of ranges) for (
    let i: number = 0;
    i < indices.length;
    i += 3
  ) {
    cuts.length = 0;
    for (let j: number = 0; j < 3; ++j) {
      const a: number = indices[i + j]!;
      const b: number = indices[i + (j + 1) % 3]!;
      // Detects arithmetic overflow in the projected vertex height.
      if (Math.abs(height(a)) === Infinity)
        return refuseGarmentWearer("positions", a, "Nonfinite skin coordinate.");
      const low: boolean = height(a) <= 0;
      if (low !== (height(b) <= 0)) cuts.push(low ? hit(a, b) : hit(b, a));
    }
    if (cuts.length === 2 && cuts[0] !== cuts[1]) {
      neighbors[cuts[0]!]!.push(cuts[1]!);
      neighbors[cuts[1]!]!.push(cuts[0]!);
    }
  }
  if (
    neighbors.every((n: number[]): boolean => n.length === 0) ||
    neighbors.some((n: number[]): boolean => n.length !== 0 && n.length !== 2)
  )
    return refuseGarmentWearer("section", center, "Missing, branching or open skin section.");
  const origin: IAutoMovieVector2 = { x: 0,y: 0 };
  // A level can cross both legs. The section is the loop round the centre.
  const around: { loop: IAutoMovieVector2[]; edges: [number, number][] }[] = [];
  const walked = new Uint8Array(points.length);
  for (let first: number = 0; first < points.length; ++first) {
    if (walked[first] || !neighbors[first]!.length) continue;
    const loop: IAutoMovieVector2[] = [];
    const edges: [number, number][] = [];
    let prior: number = -1;
    let current: number = first;
    do {
      walked[current] = 1;
      loop.push(points[current]!);
      edges.push(sources[current]!);
      const adjacent: number[] = neighbors[current]!;
      const next: number = adjacent[0] === prior ? adjacent[1]! : adjacent[0]!;
      prior = current;
      current = next;
    } while (!walked[current]);
    if (loop.length < 3 || !Planar.polygonIsSimple(loop))
      return refuseGarmentWearer("section", center, "A loop of the skin section crosses itself.");
    if (Planar.placeInRing(origin, loop, Planar.planarRounding(loop)) >= 0) around.push({ loop, edges });
  }
  if (around.length !== 1)
    return refuseGarmentWearer("section", center, "Expected one loop enclosing the anatomical centre.");
  const { loop, edges } = around[0]!;
  let area: number = 0;
  const arcs: number[] = [0,0,0,0];
  const rounding: number = Planar.planarRounding(loop);
  for (const [i,p] of loop.entries()) {
    const q: IAutoMovieVector2 = loop[(i + 1) % loop.length]!;
    if (Planar.pointOnSegment(origin, p, q, rounding))
      return refuseGarmentWearer("center", center, "Centre lies on the cut.");
    area += p.x * q.y - p.y * q.x;
    const dx: number = q.x - p.x;
    const dz: number = q.y - p.y;
    const length: number = Math.hypot(dx, dz);
    const marks: number[] = [0,1];
    for (const u of [-p.x / dx,-p.y / dz]) if (u > 0 && u < 1) marks.push(u);
    marks.sort((a: number, b: number): number => a - b);
    for (let j: number = 1; j < marks.length; ++j) {
      const u: number = (marks[j - 1]! + marks[j]!) / 2;
      const quadrant: number = (p.x + u * dx < 0 ? 1 : 0) +
        (p.y + u * dz < 0 ? 2 : 0);
      arcs[quadrant] += length * (marks[j]! - marks[j - 1]!);
    }
  }
  // Detects missing quadrant arc or arithmetic overflow.
  if (arcs.some((n: number): boolean => n <= 0 || n === Infinity))
    return refuseGarmentWearer("section", center, "Incomplete quadrant measurements.");
  // Detects degenerate or overflowing signed section area.
  if (area === 0 || Math.abs(area) === Infinity)
    return refuseGarmentWearer("section", center, "Undefined winding of the skin section.");
  return {
    success: true,
    value: {
      center: { ...center },
      points: loop,
      edges,
      left: { ...left },
      front: { ...front },
      up: { ...up },
      winding: area > 0 ? "ccw" : "cw",
      frontLeft: arcs[0]!,
      frontRight: arcs[1]!,
      backLeft: arcs[2]!,
      backRight: arcs[3]!,
    },
  };
}
