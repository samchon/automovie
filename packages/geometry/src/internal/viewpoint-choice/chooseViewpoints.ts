import type {
  AutoMovieVector3Tuple,
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMeshRayHit,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieViewpointChoice,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import { createMeshRayCaster } from "../mesh-ray-query/createMeshRayCaster";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { ISurfaceSample } from "./ISurfaceSample";
import { sampleSurface } from "./sampleSurface";

/**
 * Choose views until every surface is read from a useful distance and angle.
 *
 * Each step takes the first unread test point, tries eyes inside the region from
 * which that point is read, and keeps the eye that reads the most new area. A
 * region is a cone around the surface's normal, cut by the reach and by whatever
 * stands in the way, so the method knows no room, corner or building. The eyes
 * are spread over it by an even sequence, and equal input gives equal views.
 *
 * A point that no tried eye reads is reported unless another view reads it. The
 * number of views is small but not proven the smallest.
 *
 * @reference González-Baños and Latombe, "A Randomized Art-Gallery Algorithm for
 *   Sensor Placement", SoCG 2001, 232-240, doi:10.1145/378583.378674: eyes drawn
 *   from the region that sees an uncovered point, under limits of range and
 *   incidence. Only the idea is used; no code was ported.
 * @reference Roberts, "The Unreasonable Effectiveness of Quasirandom Sequences",
 *   2018: the even sequence by powers of the plastic number.
 */
export function chooseViewpoints(
  input: IAutoMovieViewpointChoice.IInput,
): IAutoMovieResult<IAutoMovieViewpointChoice.IResult, IAutoMovieGeometryError, null> {
  const { reach, incidence, field, clearance, candidates } = input;
  if (!(reach.minimum >= 0 && reach.maximum > reach.minimum))
    return refuseGeometry("measurement", "The reach of a view needs a farthest distance above its nearest one.", {
      path: "$input.reach", value: reach,
    });
  for (const [name, value, holds] of [
    ["spacing", input.spacing, input.spacing > 0],
    ["incidence", incidence, incidence > 0 && incidence <= Math.PI / 2],
    ["field", field, field > 0 && field <= Math.PI],
    ["clearance", clearance, clearance >= 0],
    ["candidates", candidates, Number.isInteger(candidates) && candidates >= 1],
  ] as const)
    if (!holds)
      return refuseGeometry("measurement", `The ${name} of the views is outside its range.`, {
        path: `$input.${name}`, value,
      });
  const { positions } = input.mesh;
  const mesh: IAutoMovieMesh = {
    positions,
    indices: input.mesh.indices,
    normals: null,
    uvs: null,
    skin: null,
  };
  const indices: ArrayLike<number> = triangleIndicesOf(
    mesh,
    "Viewpoint choice",
  );
  const count: number = indices.length / 3;
  const missing: number | undefined = input.triangles?.find(
    (triangle: number): boolean => !(Number.isInteger(triangle) && triangle >= 0 && triangle < count),
  );
  if (missing !== undefined)
    return refuseGeometry("measurement", "A triangle to be read is not in the mesh.", {
      path: "$input.triangles", value: missing,
    });
  const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(mesh);
  const samples: ISurfaceSample[] = sampleSurface(
    positions,
    indices,
    new Set(
      input.triangles ?? Array.from({ length: count }, (
        _: unknown,
        i: number,
      ): number => i),
    ),
    input.spacing,
  );
  const nearest: ReturnType<typeof prepareNearestSurfacePoint> =
    prepareNearestSurfacePoint(positions, indices);
  const facing: number = cosBinary64(incidence);
  const shown: number = cosBinary64(field);
  const unread: Set<number> = new Set(samples.keys());
  const sampleTree: ISampleTree | null =
    samples.length > 32 ? buildSampleTree(samples) : null;
  const nearIndices: number[] = [];

  /** The unread points that an eye reads in any direction (or within `aim`'s field), with their directions. */
  function readable(
    eye: AutoMovieVector3Tuple,
    aim?: AutoMovieVector3Tuple,
  ): Map<number, AutoMovieVector3Tuple> {
    const found: Map<number, AutoMovieVector3Tuple> = new Map();
    const checkField: boolean = aim !== undefined && field !== Math.PI;
    const ex: number = eye[0];
    const ey: number = eye[1];
    const ez: number = eye[2];
    const maxR: number = reach.maximum;
    const minR: number = reach.minimum;
    const inspect = (index: number): void => {
      const { point, normal, triangle } = samples[index]!;
      const dx: number = point[0] - ex;
      const dy: number = point[1] - ey;
      const dz: number = point[2] - ez;
      if (
        Math.abs(dx) > maxR ||
        Math.abs(dy) > maxR ||
        Math.abs(dz) > maxR
      )
        return;
      const distance: number = hypotBinary64(dx, dy, dz);
      if (distance === 0 || distance < minR || distance > maxR) return;
      const direction: AutoMovieVector3Tuple = [
        dx / distance,
        dy / distance,
        dz / distance,
      ];
      if (checkField && dot(direction, aim!) < shown) return;
      if (-dot(direction, normal) < facing) return;
      const hit: IAutoMovieMeshRayHit | null = caster.nearestHit(
        eye,
        direction,
        distance,
      );
      if (
        hit === null ||
        hit.triangle === triangle ||
        hit.distance >= distance * (1 -
        RAY_ROUNDING)
      )
        found.set(index, direction);
    };
    if (sampleTree !== null) {
      nearIndices.length = 0;
      querySampleTree(sampleTree, ex, ey, ez, maxR, unread, nearIndices);
      if (nearIndices.length > 1) nearIndices.sort((a, b) => a - b);
      for (let i: number = 0; i < nearIndices.length; ++i)
        inspect(nearIndices[i]!);
    } else {
      for (const index of unread) inspect(index);
    }
    return found;
  }
  function inView(
    found: ReadonlyMap<number, AutoMovieVector3Tuple>,
    aim: AutoMovieVector3Tuple,
  ): number[] {
    return [...found].filter(([, direction]): boolean => field === Math.PI || dot(direction, aim) >= shown)
      .map(([index]): number => index);
  }
  function areaOf(seen: readonly number[]): number {
    return seen.reduce(
      (sum: number, index: number): number => sum + samples[index]!.area,
      0,
    );
  }
  function clear(eye: AutoMovieVector3Tuple): boolean {
    const wall: ReturnType<typeof nearest> = nearest(eye, {
      within: clearance,
    });
    if (wall !== null && wall.distance < clearance * (1 - RAY_ROUNDING))
      return false;
    return input.stands?.(vectorOf(eye)) ?? true;
  }

  for (const { position, direction } of input.given ?? []) {
    const length: number = hypotBinary64(direction.x, direction.y, direction.z);
    if (length === 0)
      return refuseGeometry("measurement", "A given view needs a direction.", { path: "$input.given", value: direction });
    const aim: AutoMovieVector3Tuple = [
      direction.x / length,
      direction.y / length,
      direction.z / length,
    ];
    for (const index of readable([position.x, position.y, position.z], aim).keys())
      unread.delete(index);
  }

  const views: IAutoMovieViewpointChoice.IChosen[] = [];
  const passed: Set<number> = new Set();
  for (const [seed, { point, normal }] of samples.entries()) {
    if (!unread.has(seed) || passed.has(seed)) continue;
    let best: { eye: AutoMovieVector3Tuple; aim: AutoMovieVector3Tuple; seen: number[]; area: number; depth: number } | null = null;
    const [side, up]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = across(
      normal,
    );
    for (let k: number = 0; k < candidates; ++k) {
      const rise: number = 1 - (1 - facing) * ((k + 0.5) / candidates);
      const turn: number = 2 * Math.PI * (((k + 0.5) / PLASTIC) % 1);
      const flat: number = Math.sqrt(Math.max(0, 1 - rise * rise));
      const away: AutoMovieVector3Tuple = [0, 1, 2].map(
        (axis: number): number =>
          rise * normal[axis]! + flat * (cosBinary64(turn) * side[axis]! + sinBinary64(turn) * up[axis]!),
      ) as AutoMovieVector3Tuple;
      const free: number = caster.nearest(point, away, reach.maximum + clearance, 0, {
        excludedTriangles: new Set([samples[seed]!.triangle]),
      }) ?? Infinity;
      const far: number = Math.min(reach.maximum, free - clearance);
      const near: number = Math.max(reach.minimum, clearance);
      if (far < near || far <= 0) continue;
      const depth: number = far -
        (far -
        near) * (((k +
        0.5) /
        (PLASTIC *
        PLASTIC)) %
        1);
      const eye: AutoMovieVector3Tuple = [
        point[0] + away[0] * depth,
        point[1] + away[1] * depth,
        point[2] + away[2] * depth,
      ];
      if (!clear(eye)) continue;
      const found: Map<number, AutoMovieVector3Tuple> = readable(eye);
      const straight: AutoMovieVector3Tuple | undefined = found.get(seed);
      if (straight === undefined) continue;
      // Look at the point itself, or at the middle of all that can be read here.
      const middle: AutoMovieVector3Tuple = [0, 0, 0];
      for (const [index, direction] of found)
        for (const axis of [0, 1, 2] as const)
          middle[axis] +=
          direction[axis] * samples[index]!.area;
      const length: number = hypotBinary64(...middle);
      for (const aim of length === 0
        ? [straight]
        : [
            straight,
            [middle[0] / length, middle[1] / length, middle[2] / length] as AutoMovieVector3Tuple,
          ]) {
        const seen: number[] = inView(found, aim);
        const area: number = areaOf(seen);
        if (seen.includes(seed) && (best === null ||
          area > best.area))
          best = { eye, aim, seen, area, depth };
      }
    }
    if (best === null) {
      passed.add(seed);
      continue;
    }
    for (const index of best.seen) unread.delete(index);
    const { eye, aim, area, depth } = best;
    views.push({
      position: vectorOf(eye),
      direction: vectorOf(aim),
      target: vectorOf([
        eye[0] + aim[0] * depth,
        eye[1] + aim[1] * depth,
        eye[2] + aim[2] * depth,
      ]),
      area,
    });
  }
  const area: number = areaOf([...samples.keys()]);
  const left: number[] = [...unread];
  const value: IAutoMovieViewpointChoice.IResult = {
    views,
    area,
    read: left.length === 0 ? area : area - areaOf(left),
    unread: left.map(
      (index: number): IAutoMovieViewpointChoice.IUnread => ({
        triangle: samples[index]!.triangle,
        point: vectorOf(samples[index]!.point),
        area: samples[index]!.area,
      }),
    ),
  };
  return { success: true, value };
}

/** The real root of x^3 = x + 1. */
const PLASTIC: number = 1.324717957244746;

/** Share of a distance within which two ray lengths are one: 2^-40. */
const RAY_ROUNDING: number = 9.094947017729282e-13;

interface ISampleTree {
  readonly order: Int32Array;
  readonly boxes: Float64Array;
  readonly start: Int32Array;
  readonly count: Int32Array;
  readonly left: Int32Array;
  readonly right: Int32Array;
  readonly stack: Int32Array;
}

const SAMPLE_LEAF_SIZE: number = 16;

function buildSampleTree(samples: readonly ISurfaceSample[]): ISampleTree {
  const n: number = samples.length;
  const order: Int32Array = new Int32Array(n);
  for (let i: number = 0; i < n; ++i) order[i] = i;
  const maxNodes: number = Math.max(1, 2 * Math.ceil(n / SAMPLE_LEAF_SIZE) * 2);
  const boxes: Float64Array = new Float64Array(6 * maxNodes);
  const start: Int32Array = new Int32Array(maxNodes);
  const count: Int32Array = new Int32Array(maxNodes);
  const left: Int32Array = new Int32Array(maxNodes).fill(-1);
  const right: Int32Array = new Int32Array(maxNodes).fill(-1);
  let nextNode: number = 0;

  function build(lo: number, hi: number): number {
    const node: number = nextNode++;
    let minX: number = Infinity, minY: number = Infinity, minZ: number = Infinity;
    let maxX: number = -Infinity, maxY: number = -Infinity, maxZ: number = -Infinity;
    for (let i: number = lo; i < hi; ++i) {
      const p = samples[order[i]!]!.point;
      if (p[0] < minX) minX = p[0];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[1] > maxY) maxY = p[1];
      if (p[2] < minZ) minZ = p[2];
      if (p[2] > maxZ) maxZ = p[2];
    }
    const b: number = 6 * node;
    boxes[b] = minX;
    boxes[b + 1] = minY;
    boxes[b + 2] = minZ;
    boxes[b + 3] = maxX;
    boxes[b + 4] = maxY;
    boxes[b + 5] = maxZ;
    const len: number = hi - lo;
    if (len <= SAMPLE_LEAF_SIZE) {
      start[node] = lo;
      count[node] = len;
      return node;
    }
    const sx: number = maxX - minX;
    const sy: number = maxY - minY;
    const sz: number = maxZ - minZ;
    const axis: 0 | 1 | 2 = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2;
    const midVal: number =
      axis === 0 ? 0.5 * (minX + maxX) : axis === 1 ? 0.5 * (minY + maxY) : 0.5 * (minZ + maxZ);
    let i: number = lo;
    let j: number = hi - 1;
    while (i <= j) {
      if (samples[order[i]!]!.point[axis] < midVal) {
        ++i;
      } else {
        const tmp: number = order[i]!;
        order[i] = order[j]!;
        order[j] = tmp;
        --j;
      }
    }
    const mid: number = i > lo && i < hi ? i : lo + (len >>> 1);
    left[node] = build(lo, mid);
    right[node] = build(mid, hi);
    return node;
  }

  build(0, n);
  return {
    order,
    boxes,
    start,
    count,
    left,
    right,
    stack: new Int32Array(Math.max(64, nextNode)),
  };
}

function querySampleTree(
  tree: ISampleTree,
  ex: number,
  ey: number,
  ez: number,
  maxR: number,
  unread: ReadonlySet<number>,
  out: number[],
): void {
  const { order, boxes, start, count, left, right, stack } = tree;
  const minX: number = ex - maxR;
  const maxX: number = ex + maxR;
  const minY: number = ey - maxR;
  const maxY: number = ey + maxR;
  const minZ: number = ez - maxR;
  const maxZ: number = ez + maxR;
  let sp: number = 0;
  stack[sp++] = 0;
  while (sp > 0) {
    const node: number = stack[--sp]!;
    const b: number = 6 * node;
    if (
      boxes[b + 3]! < minX || boxes[b]! > maxX ||
      boxes[b + 4]! < minY || boxes[b + 1]! > maxY ||
      boxes[b + 5]! < minZ || boxes[b + 2]! > maxZ
    )
      continue;
    const lc: number = left[node]!;
    if (lc < 0) {
      const lo: number = start[node]!;
      const hi: number = lo + count[node]!;
      for (let i: number = lo; i < hi; ++i) {
        const idx: number = order[i]!;
        if (unread.has(idx)) out.push(idx);
      }
    } else {
      stack[sp++] = right[node]!;
      stack[sp++] = lc;
    }
  }
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function vectorOf([x, y, z]: AutoMovieVector3Tuple): IAutoMovieVector3 {
  return { x, y, z };
}

/** Two unit directions square to a unit direction and to each other. */
function across(
  [x, y, z]: AutoMovieVector3Tuple,
): [AutoMovieVector3Tuple, AutoMovieVector3Tuple] {
  const length: number = hypotBinary64(x, z);
  const side: AutoMovieVector3Tuple = length > 0.5
    ? [z / length, 0, -x / length]
    : [0, z / hypotBinary64(y, z), -y / hypotBinary64(y, z)];
  return [
    side,
    [
      y * side[2] - z * side[1],
      z * side[0] - x * side[2],
      x * side[1] - y * side[0],
    ],
  ];
}
