import { AutoMovieGeometryMeshRayQueryOperations as Ray } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import type { IHumanHairCranium } from "./IHumanHairCranium";
import { resolveHumanHeadCharts } from "./resolveHumanHeadCharts";

/**
 * Index the head, ears and neck once for draping.
 *
 * Every triangle that reaches above the neck's base joint takes part, so hair
 * also clears the ears. The eye centres give the height of the centre, and the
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
  const { positions, indices }: ReturnType<typeof viewPreparedMesh> = viewPreparedMesh(
    skin.bodyMesh,
  );
  if (!indices || skin.coordinates.length !== positions.length)
    throw new Error("Draped hair requires indexed skin and material coordinates.");

  const charts: ReadonlySet<number> = resolveHumanHeadCharts(skin.owners);
  const compact: Map<number, number> = new Map();
  const xyz: number[] = [];
  const faces: number[] = [];
  let crown: number = -Infinity;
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
    for (let k: number = 0; k < 3; ++k) {
      const raw: number = k === 0 ? a : k === 1 ? b : c;
      let id: number | undefined = compact.get(raw);
      if (id === undefined) {
        id = compact.size;
        compact.set(raw, id);
        const r3: number = 3 * raw;
        const py: number = positions[r3 + 1]!;
        xyz.push(positions[r3]!, py, positions[r3 + 2]!);
        if (charts.has(skin.coordinates[r3]!) && py > crown)
          crown = py;
      }
      faces.push(id);
    }
  }
  if (faces.length === 0)
    throw new Error("Draped hair found no skin above the neck.");
  const surface: IAutoMovieMesh = {
    positions: xyz, indices: faces, skin: null, normals: null, uvs: null,
  };
  const caster: IAutoMovieDetailedMeshRayCaster = Ray.createMeshRayCaster(surface);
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
  const middle: AutoMovieVector3Tuple = [
    joint("head").x,
    (left.y + right.y) / 2,
    (left.z + right.z) / 2,
  ];
  const front: number = reach(middle, [1, 0, 0]);
  const rear: number = reach(middle, [-1, 0, 0]);
  const centre: AutoMovieVector3Tuple = [
    middle[0] + (front - rear) / 2,
    middle[1],
    middle[2],
  ];
  return {
    centre, neck, surface,
    breadth: (reach(centre, [0, 0, 1]) + reach(centre, [0, 0, -1])) / 2,
    depth: (front + rear) / 2,
    height: crown - centre[1],
    radius(direction: AutoMovieVector3Tuple): number | null {
      return caster.nearestDetailed(centre, direction, Infinity)?.distance ?? null;
    },
    obstruct(
      from: AutoMovieVector3Tuple,
      to: AutoMovieVector3Tuple,
    ): AutoMovieVector3Tuple | null {
      const dx: number = to[0] - from[0];
      const dy: number = to[1] - from[1];
      const dz: number = to[2] - from[2];
      const length: number = Math.hypot(dx, dy, dz);
      if (length === 0) return null;
      const along: AutoMovieVector3Tuple = [dx / length, dy / length, dz / length];
      // A step leaving the skin crosses the back of its own root triangle.
      const entry: IAutoMovieDetailedMeshRayHit | null = caster.nearestDetailed(
        from, along, length, 0, FRONT_ONLY,
      );
      if (entry === null) return null;
      const px: number = from[0] + entry.distance * along[0];
      const py: number = from[1] + entry.distance * along[1];
      const pz: number = from[2] + entry.distance * along[2];
      const rx: number = px - centre[0];
      const ry: number = py - centre[1];
      const rz: number = pz - centre[2];
      const rLen: number = Math.hypot(rx, ry, rz);
      if (rLen === 0) return [px, py, pz];
      const outward: AutoMovieVector3Tuple = [rx / rLen, ry / rLen, rz / rLen];
      const point: AutoMovieVector3Tuple = [px, py, pz];
      // The nearest back face outward is where the entered solid ends.
      const exit: IAutoMovieDetailedMeshRayHit | null = caster.nearestDetailed(
        point, outward, Infinity, 0, BACK_ONLY,
      );
      return exit === null
        ? point
        : [px + exit.distance * outward[0], py + exit.distance * outward[1], pz + exit.distance * outward[2]];
    },
  };
}

const FRONT_ONLY: { readonly acceptTriangle: (_: number, front: boolean) => boolean } = {
  acceptTriangle: (_: number, front: boolean): boolean => front,
};

const BACK_ONLY: { readonly acceptTriangle: (_: number, front: boolean) => boolean } = {
  acceptTriangle: (_: number, front: boolean): boolean => !front,
};
