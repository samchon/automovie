import {
  AutoMovieGeometryMath,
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

import { HUMAN_SKIN_PLANE } from "./HUMAN_SKIN_PLANE";
import type { IHumanSkinPlane } from "./IHumanSkinPlane";
import { garmentLeftAxis } from "./garmentLeftAxis";
import { garmentWearerRows } from "./garmentWearerRows";
import { prepareGarmentSectionRanges } from "./prepareGarmentSectionRanges";
import { refuseGarmentWearer } from "./refuseGarmentWearer";
import { sectionCorners } from "./sectionCorners";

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
  const joints: IAutoMovieGarmentWearer["joints"] = structuredClone(
    wearer.joints,
  );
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
  ): IAutoMovieResult<IHumanSkinPlane, IAutoMovieGeometryError, null> {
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
  let end: number = selected.length;
  function rowAt(index: number): number {
    const vertex: number = indices[index]!;
    if (!Number.isInteger(vertex) || vertex < 0 || vertex >= count) return -1;
    return rows?.[vertex] ?? vertex;
  }
  function invalid(index: number): Reader {
    return () => refuseGarmentWearer(
      "indices",
      index,
      "Invalid triangle vertex.",
    );
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = rowAt(i);
    if (a < 0) return invalid(i);
    const b = rowAt(i + 1);
    if (b < 0) return invalid(i + 1);
    const c = rowAt(i + 2);
    if (c < 0) return invalid(i + 2);
    // Keep excluded incidences in the unused tail for an open cut.
    const keep = !active ||
      (active[a] === 1 &&
      active[b] === 1 &&
      active[c] === 1);
    if (!keep) end -= 3;
    const offset = keep ? length : end;
    selected[offset] = a;
    selected[offset + 1] = b;
    selected[offset + 2] = c;
    if (keep) length += 3;
  }
  // Every cut across the skin reads the same boxes.
  const triangles: Uint32Array = selected.subarray(0, length);
  const excluded: Uint32Array = selected.subarray(end);
  let read: ReturnType<typeof prepareGarmentSectionRanges> | undefined;
  return (center) => {
    const frame = frameAt(center);
    if (!frame.success) return frame;
    const { up, left, front } = frame.value;
    read ??= prepareGarmentSectionRanges(positions, triangles);
    const ranges: Uint32Array[] = read(up, heightOver(center, up), (
      low,
      high,
    ) => low <= 0 && high > 0)
      .map(([start, stop]) => triangles.subarray(start, stop));
    return cut(positions, ranges, excluded, center, up, left, front);
  };
}

/** The height of a place over a plane. The centre goes off first, so a plane through a seam keeps its sign. */
function heightOver(
  center: IAutoMovieVector3,
  up: IAutoMovieVector3,
): (x: number, y: number, z: number) => number {
  return (x, y, z) => up.x * (x -
    center.x) +
    up.y * (y -
    center.y) +
    up.z * (z -
    center.z);
}

interface ISegment {
  readonly joint: IAutoMovieVector3 | undefined;
  readonly frame: IHumanSkinPlane;
}

/** The native axes of the skin, turned. */
function turn(rotation: IAutoMovieQuaternion): IHumanSkinPlane {
  return {
    left: Q.rotateVector(rotation, HUMAN_SKIN_PLANE.left),
    up: Q.rotateVector(rotation, HUMAN_SKIN_PLANE.up),
    front: Q.rotateVector(rotation, HUMAN_SKIN_PLANE.front),
  };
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
  excluded: Uint32Array,
  center: IAutoMovieVector3,
  up: IAutoMovieVector3,
  left: IAutoMovieVector3,
  front: IAutoMovieVector3,
): Section {
  const heights = new Map<number, number>();
  const over = heightOver(center, up);
  function height(i: number): number {
    const prior = heights.get(i);
    if (prior !== undefined) return prior;
    const h: number = over(
      positions[3 * i]!,
      positions[3 * i + 1]!,
      positions[3 * i + 2]!,
    );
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
  // A break on a neighbouring limb also prevents a closed section.
  let connected: boolean = false;
  for (let i = 0; i < neighbors.length; ++i) {
    const degree: number = neighbors[i]!.length;
    if (!degree) continue;
    connected = true;
    if (degree === 2) continue;
    const [a, b] = sources[i]!;
    let omitted: number = 0;
    for (let j = 0; j < excluded.length; j += 3) {
      const x = excluded[j]!;
      const y = excluded[j + 1]!;
      const z = excluded[j + 2]!;
      if ((x === a ||
        y === a ||
        z === a) && (x === b ||
        y === b ||
        z === b))
        ++omitted;
    }
    return refuseGarmentWearer(
      "section", center,
      `Missing, branching or open skin section. Centre (${center.x}, ${center.y}, ${center.z}) m. ` +
      `First break at rows ${a}, ${b} with signed heights ${height(a)}, ${height(b)} m, ` +
      `degree ${degree}, excluded incident triangles ${omitted}.`,
    );
  }
  if (!connected)
    return refuseGarmentWearer(
      "section", center,
      `Missing, branching or open skin section. No selected segment at centre (${center.x}, ${center.y}, ${center.z}) m.`,
    );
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
    const rounding: number = Planar.planarRounding(loop);
    const corners: readonly IAutoMovieVector2[] = sectionCorners(
      positions,
      loop,
      edges,
      rounding,
    );
    if (corners.length < 3 || !Planar.polygonIsSimple(corners))
      return refuseGarmentWearer("section", center, "A loop of the skin section crosses itself.");
    if (Planar.placeInRing(origin, loop, rounding) >= 0)
      around.push({ loop, edges });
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
    const length: number = AutoMovieGeometryMath.hypot(dx, dz);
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
