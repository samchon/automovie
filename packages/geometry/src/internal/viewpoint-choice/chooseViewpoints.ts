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

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { createMeshRayCaster } from "../mesh-ray-query/createMeshRayCaster";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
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
  const weights: Float64Array = new Float64Array(3);
  const facing: number = Math.cos(incidence);
  const shown: number = Math.cos(field);
  const unread: Set<number> = new Set(samples.keys());

  /** The unread points that an eye reads in any direction, with their directions. */
  function readable(
    eye: AutoMovieVector3Tuple,
  ): Map<number, AutoMovieVector3Tuple> {
    const found: Map<number, AutoMovieVector3Tuple> = new Map();
    for (const index of unread) {
      const { point, normal, triangle } = samples[index]!;
      const line: AutoMovieVector3Tuple = [
        point[0] - eye[0],
        point[1] - eye[1],
        point[2] - eye[2],
      ];
      const distance: number = Math.hypot(...line);
      if (
        distance === 0 ||
        distance < reach.minimum ||
        distance > reach.maximum
      )
        continue;
      const direction: AutoMovieVector3Tuple = [
        line[0] / distance,
        line[1] / distance,
        line[2] / distance,
      ];
      if (-dot(direction, normal) < facing) continue;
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
    for (let triangle: number = 0; triangle < count; ++triangle) {
      const [a, b, c]: number[] = [0, 1, 2].map(
        (corner: number): number => 3 * indices[3 * triangle + corner]!,
      );
      if (
        closestPointOnTriangle(
          eye[0], eye[1], eye[2],
          positions[a!]!, positions[a! + 1]!, positions[a! + 2]!,
          positions[b!]!, positions[b! + 1]!, positions[b! + 2]!,
          positions[c!]!, positions[c! + 1]!, positions[c! + 2]!,
          weights,
        ) < clearance * clearance * (1 - RAY_ROUNDING)
      )
        return false;
    }
    return input.stands?.(vectorOf(eye)) ?? true;
  }

  for (const { position, direction } of input.given ?? []) {
    const length: number = Math.hypot(direction.x, direction.y, direction.z);
    if (length === 0)
      return refuseGeometry("measurement", "A given view needs a direction.", { path: "$input.given", value: direction });
    const aim: AutoMovieVector3Tuple = [
      direction.x / length,
      direction.y / length,
      direction.z / length,
    ];
    for (
      const index of
      inView(readable([position.x, position.y, position.z]), aim)
    )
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
          rise * normal[axis]! + flat * (Math.cos(turn) * side[axis]! + Math.sin(turn) * up[axis]!),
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
      const length: number = Math.hypot(...middle);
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
  const length: number = Math.hypot(x, z);
  const side: AutoMovieVector3Tuple = length > 0.5
    ? [z / length, 0, -x / length]
    : [0, z / Math.hypot(y, z), -y / Math.hypot(y, z)];
  return [
    side,
    [
      y * side[2] - z * side[1],
      z * side[0] - x * side[2],
      x * side[1] - y * side[0],
    ],
  ];
}
