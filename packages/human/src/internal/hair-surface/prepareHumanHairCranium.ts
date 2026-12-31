import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshRayQueryOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_SURFACE_PARTS } from "../skin-rig/HUMAN_SURFACE_PARTS";
import type { IHumanHairCranium } from "./IHumanHairCranium";
import { resolveHumanHeadCharts } from "./resolveHumanHeadCharts";

/**
 * Index the head, ears and neck once for the hair on them.
 *
 * Every head or trunk triangle above the neck's base joint takes part, the ears
 * included. The eye centres give the height of the centre, and the
 * skin met fore, aft and to each side at that height gives its place and the
 * two half widths. The vertex is the highest point of the head wall.
 *
 * @param skin Immutable prepared rest body in the +X anterior, +Y up frame.
 * @throws {Error} Without the head, neck and eye joints or a closed wall at
 *   eye height.
 */
export function prepareHumanHairCranium(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "coordinates" | "owners" | "restBones">,
): IHumanHairCranium {
  function joint(
    name: "head" | "leftEye" | "neck" | "rightEye",
  ): IAutoMovieVector3 {
    const bone: IAutoMovieResolvedBone | undefined =
      skin.restBones.find(
        (item: IAutoMovieResolvedBone): boolean => item.bone === name,
      );
    if (bone === undefined)
      throw new Error("Draped hair requires " + name + ".");
    return bone.worldPosition;
  }
  const left: IAutoMovieVector3 = joint("leftEye");
  const right: IAutoMovieVector3 = joint("rightEye");
  const neck: number = joint("neck").y;
  const { positions, indices }: IAutoMovieMesh = skin.bodyMesh;
  if (!indices || skin.coordinates.length !== positions.length)
    throw new Error("Draped hair requires indexed skin and material coordinates.");

  const charts: ReadonlySet<number> = resolveHumanHeadCharts(skin.owners);
  const parts = new Set(Object.values(HUMAN_SURFACE_PARTS)
    .filter(({ region }) => region === "head" || region === "ear" || region === "trunk")
    .flatMap(({ owners }) => owners));
  const belongs = skin.owners.map((name) => parts.has(name));
  const compact: Map<number, number> = new Map();
  const xyz: number[] = [];
  const faces: number[] = [];
  let crown: number = -Infinity;
  let extent = 0;
  const middle: AutoMovieVector3Tuple = [
    joint("head").x,
    (left.y + right.y) / 2,
    (left.z + right.z) / 2,
  ];
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (
      positions[3 * a + 1]! <= neck &&
      positions[3 * b + 1]! <= neck &&
      positions[3 * c + 1]! <= neck
    )
      continue;
    if (!belongs[skin.coordinates[3 * a]!] &&
        !belongs[skin.coordinates[3 * b]!] &&
        !belongs[skin.coordinates[3 * c]!]) continue;
    for (let k: number = 0; k < 3; ++k) {
      const raw: number = k === 0 ? a : k === 1 ? b : c;
      let id: number | undefined = compact.get(raw);
      if (id === undefined) {
        id = compact.size;
        compact.set(raw, id);
        const r3: number = 3 * raw;
        const py: number = positions[r3 + 1]!;
        xyz.push(positions[r3]!, py, positions[r3 + 2]!);
        extent = Math.max(extent, Math.abs(positions[r3]! - middle[0]) +
          Math.abs(py - middle[1]) + Math.abs(positions[r3 + 2]! - middle[2]));
        if (charts.has(skin.coordinates[r3]!) && py > crown) crown = py;
      }
      faces.push(id);
    }
  }
  if (faces.length === 0)
    throw new Error("Draped hair found no skin above the neck.");
  const surface: IAutoMovieMesh = {
    positions: xyz,
    indices: faces,
    skin: null,
    normals: null,
    uvs: null,
  };
  const caster: IAutoMovieDetailedMeshRayCaster = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(
    surface,
  );
  function reach(
    origin: AutoMovieVector3Tuple,
    direction: AutoMovieVector3Tuple,
  ): number {
    const hit: IAutoMovieDetailedMeshRayHit | null = caster.nearestDetailed(
      origin,
      direction,
      Infinity,
    );
    if (hit === null || hit.distance <= 0)
      throw new Error("Draped hair requires a closed head at eye height.");
    return hit.distance;
  }
  const front: number = reach(middle, [1, 0, 0]);
  const rear: number = reach(middle, [-1, 0, 0]);
  const centre: AutoMovieVector3Tuple = [
    middle[0] + (front - rear) / 2,
    middle[1],
    middle[2],
  ];
  // Cast towards the head from beyond its outermost possible point.
  // The L1 radius encloses the compact wall about the eye midpoint.
  // The eye measurements above still use the first wall from the inside.
  const span = extent + Math.abs(centre[0] - middle[0]);
  function outer(
    height: number,
    [x, y, z]: AutoMovieVector3Tuple,
  ): number | null {
    const far = 2 * (span + Math.abs(height));
    const hit = caster.nearestDetailed(
      [centre[0] + far * x, centre[1] + height + far * y, centre[2] + far * z],
      [-x, -y, -z],
      far,
    );
    return hit ? far - hit.distance : null;
  }
  return {
    centre,
    neck,
    breadth: (reach(centre, [0, 0, 1]) + reach(centre, [0, 0, -1])) / 2,
    depth: (front + rear) / 2,
    height: crown - centre[1],
    radius(direction: AutoMovieVector3Tuple): number | null {
      return outer(0, direction);
    },
    girth(height: number, azimuth: number): number | null {
      return outer(height, [
        AutoMovieGeometryMath.cos(azimuth),
        0,
        AutoMovieGeometryMath.sin(azimuth),
      ]);
    },
  };
}
