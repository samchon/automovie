import { AutoMovieGeometryMeshRayQueryOperations as Ray } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { viewPreparedMesh } from "../skin-rig/archive/viewPreparedMesh";
import { HUMAN_EAR_OWNERS } from "./HUMAN_EAR_OWNERS";
import type { IHumanScalpBinding } from "./IHumanScalpBinding";
import type { IHumanScalpTrace } from "./IHumanScalpTrace";
import { resolveHumanHeadCharts } from "./resolveHumanHeadCharts";

/**
 * Intersect a star-shaped cranial patch with a meridian fan in neutral figure
 * metres. The cranium supplies the sagittal origin and the eye centres the
 * horizontal plane and midline. Only triangles on the head wall supply
 * roots. The ears cover the wall they stand on, so a ray that meets one has no
 * root. The orbital inserts do not participate.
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
  const ox: number = centreX ?? head.x;
  const oy: number = (left.y + right.y) / 2;
  const oz: number = (left.z + right.z) / 2;
  const origin: AutoMovieVector3Tuple = [ox, oy, oz];
  if (left.z >= right.z || floor >= oy)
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
      const r3: number = 3 * raw;
      xyz.push(positions[r3]!, positions[r3 + 1]!, positions[r3 + 2]!);
    }
    return id;
  }
  // Wall, ear or neither, by owner.
  const kinds: Uint8Array = Uint8Array.from(skin.owners, (owner: string, index: number): number =>
    charts.has(index) ? WALL : HUMAN_EAR_OWNERS.has(owner) ? EAR : 0,
  );
  const wall: boolean[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    const ka: number = kinds[skin.coordinates[3 * a]!]!;
    const kb: number = kinds[skin.coordinates[3 * b]!]!;
    const kc: number = kinds[skin.coordinates[3 * c]!]!;
    if (ka === 0 || kb === 0 || kc === 0) continue;
    if (positions[3 * a + 1]! < floor &&
        positions[3 * b + 1]! < floor &&
        positions[3 * c + 1]! < floor) continue;
    faces.push(corner(a), corner(b), corner(c));
    wall.push(ka === WALL && kb === WALL && kc === WALL);
  }
  if (!wall.includes(true))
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
  return { generation: {}, origin: [ox, oy, oz], extent, sample };

  function extent(azimuth: number): number {
    return boundary(azimuth, trace);
  }

  function trace(azimuth: number, polar: number): AutoMovieVector3Tuple | null {
    const sine: number = Math.sin(polar);
    const dx: number = sine * Math.cos(azimuth);
    const dy: number = Math.cos(polar);
    const dz: number = sine * Math.sin(azimuth);
    const hit: IAutoMovieDetailedMeshRayHit | null =
      caster.nearestDetailed(origin, [dx, dy, dz], Infinity);
    if (hit === null || hit.distance <= 0 || !wall[hit.triangle]) return null;
    const py: number = oy + hit.distance * dy;
    return py < floor
      ? null
      : [ox + hit.distance * dx, py, oz + hit.distance * dz];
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
    const dirX: number = sine * x;
    const dirY: number = cosine;
    const dirZ: number = sine * z;
    const hit: IAutoMovieDetailedMeshRayHit | null =
      caster.nearestDetailed(origin, [dirX, dirY, dirZ], Infinity);
    if (hit === null || hit.distance <= 0)
      throw new Error(`Missing cranial contact at (${azimuth}, ${fraction}).`);
    if (!wall[hit.triangle]) return null;
    const i: number = 3 * hit.triangle;
    const a: number = faces[i]!;
    const b: number = faces[i + 1]!;
    const c: number = faces[i + 2]!;
    const a3: number = 3 * a;
    const b3: number = 3 * b;
    const c3: number = 3 * c;
    const px: number = xyz[a3]!;
    const py: number = xyz[a3 + 1]!;
    const pz: number = xyz[a3 + 2]!;
    const qx: number = xyz[b3]!;
    const qy: number = xyz[b3 + 1]!;
    const qz: number = xyz[b3 + 2]!;
    const rx: number = xyz[c3]!;
    const ry: number = xyz[c3 + 1]!;
    const rz: number = xyz[c3 + 2]!;
    const u: number = hit.barycentric[0];
    const v: number = hit.barycentric[1];
    const w: number = hit.barycentric[2];
    const posX: number = u * px + v * qx + w * rx;
    const posY: number = u * py + v * qy + w * ry;
    const posZ: number = u * pz + v * qz + w * rz;
    const e1x: number = qx - px;
    const e1y: number = qy - py;
    const e1z: number = qz - pz;
    const e2x: number = rx - px;
    const e2y: number = ry - py;
    const e2z: number = rz - pz;
    const cxN: number = e1y * e2z - e1z * e2y;
    const cyN: number = e1z * e2x - e1x * e2z;
    const czN: number = e1x * e2y - e1y * e2x;
    const nLen: number = Math.hypot(cxN, cyN, czN);
    if (nLen === 0 || posY < floor)
      throw new Error("Invalid cranial contact.");
    const nSign: number = hit.frontFacing ? -1 / nLen : 1 / nLen;
    const nx: number = nSign * cxN;
    const ny: number = nSign * cyN;
    const nz: number = nSign * czN;
    // Differentiate p = origin + distance * direction on the triangle
    // plane. Eliminate the unknown distance derivative using n dot dp = 0.
    const dx: number = -cosine * x;
    const dy: number = sine;
    const dz: number = -cosine * z;
    const incidence: number = nx * dirX + ny * dirY + nz * dirZ;
    if (incidence <= 0) throw new Error("Grazing scalp contact.");
    const ratio: number = (nx * dx + ny * dy + nz * dz) / incidence;
    const tx: number = dx - ratio * dirX;
    const ty: number = dy - ratio * dirY;
    const tz: number = dz - ratio * dirZ;
    const tLen: number = Math.hypot(tx, ty, tz);
    if (tLen === 0) throw new Error("Undefined scalp meridian.");
    return {
      position: [posX, posY, posZ],
      normal: [nx, ny, nz],
      tangent: [tx / tLen, ty / tLen, tz / tLen],
      contact: {
        vertices: [vertices[a]!, vertices[b]!, vertices[c]!],
        weights: hit.barycentric,
      },
    };
  }
}

/** A surface that can carry a root. */
const WALL: number = 1;

/** A surface that covers the wall under it. */
const EAR: number = 2;
