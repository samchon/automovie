import {
  AutoMovieGeometryMeshRayQueryOperations as Ray,
  AutoMovieGeometrySolidVector as Vector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import type { IHumanScalpBinding } from "./IHumanScalpBinding";
import type { IHumanScalpTrace } from "./IHumanScalpTrace";
import { resolveHumanHeadCharts } from "./resolveHumanHeadCharts";

/**
 * Intersect a star-shaped cranial patch with a meridian fan in neutral figure
 * metres. The cranium supplies the sagittal origin and the eye centres the
 * horizontal plane and midline. Only triangles on the head wall supply
 * roots. Neither the ears nor the orbital inserts participate.
 *
 * @param skin Immutable prepared rest body in the +X anterior, +Y up frame.
 * @param boundary Hairline polar angle from +Y at each azimuth, given the skin
 *   the meridian runs over.
 * @param centreX Midpoint of the comb's front and rear skin contacts at eye
 *   height, metres. An isolated chart without a comb uses the head pivot.
 */
export function prepareHumanScalpSurface(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "owners" | "coordinates" | "restBones">,
  boundary: (azimuth: number, trace: IHumanScalpTrace) => number,
  centreX?: number,
): IHumanScalpBinding {
  function joint(name: "leftEye" | "rightEye" | "head"): IAutoMovieVector3 {
    const bone: IAutoMovieResolvedBone | undefined = skin.restBones.find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === name,
    );
    if (bone === undefined) throw new Error(`Scalp requires a rest ${name}.`);
    return bone.worldPosition;
  }
  const head: IAutoMovieVector3 = joint("head");
  const floor: number = head.y;
  const left: IAutoMovieVector3 = joint("leftEye");
  const right: IAutoMovieVector3 = joint("rightEye");
  const origin: AutoMovieVector3Tuple = [
    centreX ?? head.x,
    (left.y + right.y) / 2,
    (left.z + right.z) / 2,
  ];
  if (left.z >= right.z || floor >= origin[1])
    throw new Error("Expected a neutral upright head with separate eye centres.");
  const charts: ReadonlySet<number> = resolveHumanHeadCharts(skin.owners);
  const { positions, indices }: ReturnType<typeof viewPreparedMesh> = viewPreparedMesh(
    skin.bodyMesh,
  );
  if (
    !indices ||
    skin.coordinates.length !== positions.length ||
    indices.length % 3 !== 0
  )
    throw new Error("Scalp requires indexed skin and material coordinates.");

  // Keep complete triangles intersecting the head half-space. A compact
  // local index avoids copying the whole body into the ray hierarchy.
  const compact: Map<number, number> = new Map();
  const xyz: number[] = [];
  const faces: number[] = [];
  const vertices: number[] = [];
  function corner(raw: number): number {
    let id: number | undefined = compact.get(raw);
    if (id === undefined) {
      id = vertices.length;
      vertices.push(raw);
      compact.set(raw, id);
      xyz.push(
        positions[3 * raw]!,
        positions[3 * raw + 1]!,
        positions[3 * raw + 2]!,
      );
    }
    return id;
  }
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (!charts.has(skin.coordinates[3 * a]!) ||
        !charts.has(skin.coordinates[3 * b]!) ||
        !charts.has(skin.coordinates[3 * c]!)) continue;
    if (positions[3 * a + 1]! < floor &&
        positions[3 * b + 1]! < floor &&
        positions[3 * c + 1]! < floor) continue;
    faces.push(corner(a), corner(b), corner(c));
  }
  if (faces.length === 0)
    throw new Error("Scalp has no eligible head triangles.");
  const caster: IAutoMovieDetailedMeshRayCaster = Ray.createMeshRayCaster(
    {
      positions: xyz,
      indices: faces,
      skin: null,
      normals: null,
      uvs: null,
    },
  );
  function point(index: number): AutoMovieVector3Tuple {
    return [xyz[3 * index]!, xyz[3 * index + 1]!, xyz[3 * index + 2]!];
  }
  return { generation: {}, origin: [...origin], extent, sample };

  function extent(azimuth: number): number {
    return boundary(azimuth, trace);
  }

  function trace(azimuth: number, polar: number): AutoMovieVector3Tuple | null {
    const sine: number = Math.sin(polar);
    const direction: AutoMovieVector3Tuple =
      [sine * Math.cos(azimuth), Math.cos(polar), sine * Math.sin(azimuth)];
    const hit: IAutoMovieDetailedMeshRayHit | null =
      caster.nearestDetailed(origin, direction, Infinity);
    if (hit === null || hit.distance <= 0) return null;
    const point: AutoMovieVector3Tuple = Vector.combine([[1, origin], [hit.distance, direction]]);
    return point[1] < floor ? null : point;
  }

  function sample(
    azimuth: number,
    fraction: number,
  ): ReturnType<IHumanScalpBinding["sample"]> {
    // Reject infinite azimuth before modulo reduction produces NaN.
    if (Math.abs(azimuth) === Infinity || fraction < 0 || fraction > 1)
      throw new RangeError("Expected a finite azimuth and a hairline-to-crown fraction.");
    const turn: number = 2 * Math.PI;
    const remainder: number = azimuth % turn;
    const positive: number = remainder < 0 ? remainder + turn : remainder;
    const angle: number = fraction === 1 || positive === turn || positive === 0
      ? 0
      : positive;
    const limit: number = extent(angle);
    if (limit <= 0 || limit >= Math.PI)
      throw new RangeError("Expected a hairline between the polar singularities.");
    const polar: number = (1 - fraction) * limit;
    const x: number = Math.cos(angle);
    const z: number = Math.sin(angle);
    const sine: number = Math.sin(polar);
    const cosine: number = Math.cos(polar);
    const direction: AutoMovieVector3Tuple = [sine * x, cosine, sine * z];
    const hit: IAutoMovieDetailedMeshRayHit | null =
      caster.nearestDetailed(origin, direction, Infinity);
    if (hit === null || hit.distance <= 0)
      throw new Error(`Missing cranial contact at (${azimuth}, ${fraction}).`);
    const i: number = 3 * hit.triangle;
    const a: number = faces[i]!;
    const b: number = faces[i + 1]!;
    const c: number = faces[i + 2]!;
    const p: AutoMovieVector3Tuple = point(a);
    const q: AutoMovieVector3Tuple = point(b);
    const r: AutoMovieVector3Tuple = point(c);
    const [u, v, w]: AutoMovieVector3Tuple = hit.barycentric;
    const position: AutoMovieVector3Tuple = Vector.combine([
      [u, p],
      [v, q],
      [w, r],
    ]);
    const n: AutoMovieVector3Tuple | null = Vector.unit(
      Vector.cross(Vector.sub(q, p), Vector.sub(r, p)),
    );
    if (n === null || position[1] < floor)
      throw new Error("Invalid cranial contact.");
    const normal: AutoMovieVector3Tuple = hit.frontFacing
      ? Vector.scale(n, -1)
      : n;
    // Differentiate p = origin + distance * direction on the triangle
    // plane. Eliminate the unknown distance derivative using n dot dp = 0.
    const d: AutoMovieVector3Tuple = [-cosine * x, sine, -cosine * z];
    const incidence: number = Vector.dot(normal, direction);
    if (incidence <= 0) throw new Error("Grazing scalp contact.");
    const tangent: AutoMovieVector3Tuple | null = Vector.unit(
      Vector.sub(d, Vector.scale(direction, Vector.dot(normal, d) / incidence)),
    );
    if (tangent === null) throw new Error("Undefined scalp meridian.");
    return {
      position,
      normal,
      tangent,
      contact: {
        vertices: [vertices[a]!, vertices[b]!, vertices[c]!],
        weights: hit.barycentric,
      },
    };
  }
}
