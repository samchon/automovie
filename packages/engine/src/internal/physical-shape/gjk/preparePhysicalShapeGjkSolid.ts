import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicsGjkTypes } from "../../../physics/AutoMovieEnginePhysicsGjkTypes";
import { PHYSICAL_HULL_COORDS } from "../../convex-hull/physical-hull/PHYSICAL_HULL_COORDS";
import { PHYSICAL_HULL_SOURCE_POINTS } from "../../convex-hull/physical-hull/PHYSICAL_HULL_SOURCE_POINTS";
import { GJK_ADMITTED_COORDS } from "./GJK_ADMITTED_COORDS";
import { readGjkCorePoints } from "./readGjkCorePoints";

/**
 * Prepare a shape as a support solid at its parent pose, in world metres.
 *
 * The core is a sphere's centre, a capsule's axis ends, a box's corners or a
 * hull's vertices, widened by the sphere's or capsule's radius. Core vertices
 * are packed once into a flat `Float64Array` and transformed via a single 3x3
 * rotation matrix per placement into a pre-validated world `Float64Array`
 * (`GJK_ADMITTED_COORDS`) so `admit` runs in O(1) with zero object churn.
 */
export function preparePhysicalShapeGjkSolid(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => AutoMovieEnginePhysicsGjkTypes.ISolid {
  const ownPx: number = shape.transform.position.x;
  const ownPy: number = shape.transform.position.y;
  const ownPz: number = shape.transform.position.z;
  const hasOwnPos: boolean = ownPx !== 0 || ownPy !== 0 || ownPz !== 0;
  const ownQx: number = shape.transform.rotation.x;
  const ownQy: number = shape.transform.rotation.y;
  const ownQz: number = shape.transform.rotation.z;
  const ownQw: number = shape.transform.rotation.w;
  const hasOwnRot: boolean =
    ownQx !== 0 || ownQy !== 0 || ownQz !== 0 || ownQw !== 1;
  const radius: number =
    shape.kind === "sphere" || shape.kind === "capsule" ? shape.radius : 0;

  // A sphere's one point is its centre, which no rotation moves.
  if (shape.kind === "sphere") {
    return (pose) => {
      const pp: IAutoMovieVector3 = pose.position;
      let wx: number = pp.x;
      let wy: number = pp.y;
      let wz: number = pp.z;
      if (hasOwnPos) {
        const q: IAutoMovieQuaternion = pose.rotation;
        const tx: number = 2 * (q.y * ownPz - q.z * ownPy);
        const ty: number = 2 * (q.z * ownPx - q.x * ownPz);
        const tz: number = 2 * (q.x * ownPy - q.y * ownPx);
        wx += ownPx + q.w * tx + (q.y * tz - q.z * ty);
        wy += ownPy + q.w * ty + (q.z * tx - q.x * tz);
        wz += ownPz + q.w * tz + (q.x * ty - q.y * tx);
      }
      const worldCoords: Float64Array = new Float64Array(3);
      worldCoords[0] = wx;
      worldCoords[1] = wy;
      worldCoords[2] = wz;
      const valid: boolean =
        Number.isFinite(wx) && Number.isFinite(wy) && Number.isFinite(wz);
      return createPackedSolid(worldCoords, radius, valid);
    };
  }

  let coords: Float64Array;
  let count: number;
  const hullWithCoords:
    | (NonNullable<Extract<IAutoMoviePhysicalShape, { kind: "hull" }>["hull"]> & {
        readonly [PHYSICAL_HULL_COORDS]?: Float64Array;
      })
    | undefined =
    shape.kind === "hull" &&
    shape.hull !== undefined &&
    (shape as { readonly [PHYSICAL_HULL_SOURCE_POINTS]?: readonly IAutoMovieVector3[] })[
      PHYSICAL_HULL_SOURCE_POINTS
    ] === shape.points
      ? shape.hull
      : undefined;
  const prepacked: Float64Array | undefined =
    hullWithCoords?.[PHYSICAL_HULL_COORDS];
  if (prepacked !== undefined && prepacked.length > 0) {
    coords = prepacked;
    count = prepacked.length / 3;
  } else {
    const core: readonly IAutoMovieVector3[] =
      hullWithCoords !== undefined && hullWithCoords.vertices.length > 0
        ? hullWithCoords.vertices
        : shape.kind === "hull"
          ? shape.points
          : readGjkCorePoints(shape)!;
    count = core.length;
    coords = new Float64Array(count * 3);
    for (let i: number = 0, o: number = 0; i < count; ++i, o += 3) {
      const p: IAutoMovieVector3 = core[i]!;
      coords[o] = p.x;
      coords[o + 1] = p.y;
      coords[o + 2] = p.z;
    }
  }
  const coordLength: number = count * 3;

  return (pose) => {
    const pp: IAutoMovieVector3 = pose.position;
    const pq: IAutoMovieQuaternion = pose.rotation;
    const pqx: number = pq.x;
    const pqy: number = pq.y;
    const pqz: number = pq.z;
    const pqw: number = pq.w;

    let cx: number = pp.x;
    let cy: number = pp.y;
    let cz: number = pp.z;
    if (hasOwnPos) {
      const tx: number = 2 * (pqy * ownPz - pqz * ownPy);
      const ty: number = 2 * (pqz * ownPx - pqx * ownPz);
      const tz: number = 2 * (pqx * ownPy - pqy * ownPx);
      cx += ownPx + pqw * tx + (pqy * tz - pqz * ty);
      cy += ownPy + pqw * ty + (pqz * tx - pqx * tz);
      cz += ownPz + pqw * tz + (pqx * ty - pqy * tx);
    }

    let qx: number;
    let qy: number;
    let qz: number;
    let qw: number;
    if (hasOwnRot) {
      qx = pqw * ownQx + pqx * ownQw + pqy * ownQz - pqz * ownQy;
      qy = pqw * ownQy - pqx * ownQz + pqy * ownQw + pqz * ownQx;
      qz = pqw * ownQz + pqx * ownQy - pqy * ownQx + pqz * ownQw;
      qw = pqw * ownQw - pqx * ownQx - pqy * ownQy - pqz * ownQz;
    } else {
      qx = pqx;
      qy = pqy;
      qz = pqz;
      qw = pqw;
    }

    const xx: number = 2 * qx * qx;
    const yy: number = 2 * qy * qy;
    const zz: number = 2 * qz * qz;
    const xy: number = 2 * qx * qy;
    const xz: number = 2 * qx * qz;
    const yz: number = 2 * qy * qz;
    const wx: number = 2 * qw * qx;
    const wy: number = 2 * qw * qy;
    const wz: number = 2 * qw * qz;
    const m00: number = 1 - yy - zz;
    const m01: number = xy - wz;
    const m02: number = xz + wy;
    const m10: number = xy + wz;
    const m11: number = 1 - xx - zz;
    const m12: number = yz - wx;
    const m20: number = xz - wy;
    const m21: number = yz + wx;
    const m22: number = 1 - xx - yy;

    const worldCoords: Float64Array = new Float64Array(coordLength);
    let valid: boolean = coordLength > 0;
    for (let o: number = 0; o < coordLength; o += 3) {
      const px: number = coords[o]!;
      const py: number = coords[o + 1]!;
      const pz: number = coords[o + 2]!;
      const ox: number = cx + m00 * px + m01 * py + m02 * pz;
      const oy: number = cy + m10 * px + m11 * py + m12 * pz;
      const oz: number = cz + m20 * px + m21 * py + m22 * pz;
      worldCoords[o] = ox;
      worldCoords[o + 1] = oy;
      worldCoords[o + 2] = oz;
      if (
        valid &&
        (!Number.isFinite(ox) || !Number.isFinite(oy) || !Number.isFinite(oz))
      )
        valid = false;
    }
    return createPackedSolid(worldCoords, radius, valid);
  };
}

function createPackedSolid(
  worldCoords: Float64Array,
  radius: number,
  valid: boolean,
): AutoMovieEnginePhysicsGjkTypes.ISolid {
  return new PackedGjkSolid(worldCoords, radius, valid);
}

/**
 * Monomorphic GJK solid holding pre-transformed world coordinates with lazy
 * `points` materialization and a fixed V8 hidden class (zero `Object.defineProperty`).
 */
class PackedGjkSolid implements AutoMovieEnginePhysicsGjkTypes.ISolid {
  public readonly radius: number;
  public readonly [GJK_ADMITTED_COORDS]?: Float64Array;
  private readonly coords: Float64Array;

  public constructor(
    worldCoords: Float64Array,
    radius: number,
    valid: boolean,
  ) {
    this.radius = radius;
    this.coords = worldCoords;
    this[GJK_ADMITTED_COORDS] = valid ? worldCoords : undefined;
  }

  public get points(): readonly IAutoMovieVector3[] {
    const worldCoords: Float64Array = this.coords;
    const len: number = worldCoords.length;
    const out: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(len / 3);
    for (let i: number = 0, o: number = 0; o < len; ++i, o += 3)
      out[i] = {
        x: worldCoords[o]!,
        y: worldCoords[o + 1]!,
        z: worldCoords[o + 2]!,
      };
    return out;
  }
}
