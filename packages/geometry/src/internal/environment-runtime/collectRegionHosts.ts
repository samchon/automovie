import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { cross, dot, normalize, subtract } from "../vectors/vector3";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import type { IHostMatter } from "./IHostMatter";

const DEFAULT_THICKNESS: number = 0.2;

/**
 * Derive solid `IHostMatter` descriptors for every boundary face of a compiled
 * enclosed region so openings referencing `hostId` resolve against real geometry (#8828).
 */
export function collectRegionHosts(
  region: IEnvironmentRegionRecord,
  thickness: number = DEFAULT_THICKNESS,
): IHostMatter[] {
  const hosts: IHostMatter[] = [];
  for (const face of region.faces) {
    if (face.outline.length < 3) continue;
    // Outward normal points out of the region (opposite of inward `face.normal`).
    const zAxis: IAutoMovieVector3 = {
      x: -face.normal.x,
      y: -face.normal.y,
      z: -face.normal.z,
    };
    const seed: IAutoMovieVector3 =
      Math.abs(zAxis.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    const xAxis: IAutoMovieVector3 = normalize(cross(seed, zAxis));
    const yAxis: IAutoMovieVector3 = normalize(cross(zAxis, xAxis));

    let cx: number = 0;
    let cy: number = 0;
    let cz: number = 0;
    for (const p of face.outline) {
      cx += p.x;
      cy += p.y;
      cz += p.z;
    }
    const n: number = face.outline.length;
    const origin: IAutoMovieVector3 = { x: cx / n, y: cy / n, z: cz / n };

    const outline: IAutoMovieVector2[] = face.outline.map((p) => {
      const d: IAutoMovieVector3 = subtract(p, origin);
      return { x: dot(d, xAxis), y: dot(d, yAxis) };
    });

    const rotation = basisToQuaternion(xAxis, yAxis, zAxis);
    const bounds: IAutoMovieWorldBounds = padFaceBounds(face.outline, thickness * 0.5);
    const hostType: IHostMatter["type"] = face.kind === "wall" ? "wall" : "slab";
    hosts.push({
      id: face.id,
      type: hostType,
      frame: { position: origin, rotation },
      thickness,
      outline,
      bounds,
    });
  }
  return hosts;
}

function padFaceBounds(
  points: readonly IAutoMovieVector3[],
  pad: number,
): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (p.z > maxZ) maxZ = p.z;
  }
  return {
    min: { x: minX - pad, y: minY - pad, z: minZ - pad },
    max: { x: maxX + pad, y: maxY + pad, z: maxZ + pad },
  };
}

function basisToQuaternion(
  x: IAutoMovieVector3,
  y: IAutoMovieVector3,
  z: IAutoMovieVector3,
): { readonly x: number; readonly y: number; readonly z: number; readonly w: number } {
  const trace: number = x.x + y.y + z.z;
  let qx: number;
  let qy: number;
  let qz: number;
  let qw: number;
  if (trace > 0) {
    const s: number = Math.sqrt(trace + 1) * 2;
    qw = 0.25 * s;
    qx = (y.z - z.y) / s;
    qy = (z.x - x.z) / s;
    qz = (x.y - y.x) / s;
  } else if (x.x > y.y && x.x > z.z) {
    const s: number = Math.sqrt(1 + x.x - y.y - z.z) * 2;
    qw = (y.z - z.y) / s;
    qx = 0.25 * s;
    qy = (y.x + x.y) / s;
    qz = (z.x + x.z) / s;
  } else if (y.y > z.z) {
    const s: number = Math.sqrt(1 + y.y - x.x - z.z) * 2;
    qw = (z.x - x.z) / s;
    qx = (y.x + x.y) / s;
    qy = 0.25 * s;
    qz = (z.y + y.z) / s;
  } else {
    const s: number = Math.sqrt(1 + z.z - x.x - y.y) * 2;
    qw = (x.y - y.x) / s;
    qx = (z.x + x.z) / s;
    qy = (z.y + y.z) / s;
    qz = 0.25 * s;
  }
  const len: number = hypotBinary64(hypotBinary64(qx, qy), hypotBinary64(qz, qw));
  if (len > 0) {
    return { x: qx / len, y: qy / len, z: qz / len, w: qw / len };
  }
  return { x: 0, y: 0, z: 0, w: 1 };
}
