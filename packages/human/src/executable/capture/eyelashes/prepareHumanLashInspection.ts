import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshRayQueryOperations,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshRayCaster,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLashRoot } from "../../../internal/eyelashes/IHumanLashRoot";
import type { IHumanLashSet } from "../../../internal/eyelashes/IHumanLashSet";
import type { IHumanLashShafts } from "../../../internal/eyelashes/IHumanLashShafts";
import type { IHumanLashSkin } from "../../../internal/eyelashes/IHumanLashSkin";
import { readHumanLashSeat } from "../../../internal/eyelashes/readHumanLashSeat";
import type { IHumanLashMeasurement } from "./IHumanLashMeasurement";
import type { IHumanLashObstacle } from "./IHumanLashObstacle";

/**
 * Prepare measurements of posed lashes against the posed skin.
 *
 * Keep any rest triangle whose box can meet the sphere the shafts
 * reach from the globe centre. Each measurement
 * reads the current positions of those triangles, so it follows blinks,
 * correctives and head motion. Shaft pieces are cast against them through
 * the core ray caster; the first piece starts on its own skin triangle, so a
 * hit within `ROOT_CONTACT` of the root is the root itself. Upper and lower
 * shafts are compared piece by piece at root radius after a box screen.
 *
 * @param skin The rest generation the sets were bound to.
 * @param refresh Read posed lid vertices outside the set's own roots, when the
 *   supplied positions are only partially updated.
 * @returns A measurement of one set on its current skin and globe.
 */
export function prepareHumanLashInspection(
  skin: IHumanLashSkin,
  refresh?: (vertices: Uint32Array) => void,
): (
  set: IHumanLashSet,
  positions: ArrayLike<number>,
  shafts: IHumanLashShafts,
  globe?: IHumanLashObstacle,
) => IHumanLashMeasurement {
  const rest: ArrayLike<number> = skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = skin.bodyMesh.indices;
  if (!indices) throw new Error("Lash inspection needs an indexed skin");
  const lids: Partial<Record<IHumanLashSet["side"], {
    rows: IHumanLashSet["rows"];
    vertices: Uint32Array;
    length: number;
    faces: Uint32Array;
    extra: Uint32Array;
  }>> = {};
  return measure;

  /** The skin that lashes of a length can touch from their roots. */
  function select(side: "left" | "right", roots: readonly IHumanLashRoot[], length: number): Uint32Array {
    const bone = `${side}Eye` as const;
    const frame: IAutoMovieResolvedBone | undefined = skin.restBones.find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === bone,
    );
    if (frame === undefined) return new Uint32Array();
    const { x, y, z }: IAutoMovieVector3 = frame.worldPosition;
    let reach: number = 0;
    for (const lash of roots) {
      const root: AutoMovieVector3Tuple = readHumanLashSeat(rest, lash);
      reach = Math.max(reach, length + AutoMovieGeometryMath.hypot(root[0] - x, root[1] - y, root[2] - z));
    }
    const near: number[] = [];
    for (let offset: number = 0; offset + 2 < indices!.length; offset += 3) {
      const a: number = 3 * indices![offset]!;
      const b: number = 3 * indices![offset + 1]!;
      const c: number = 3 * indices![offset + 2]!;
      if (
        Math.min(rest[a]!, rest[b]!, rest[c]!) > x + reach ||
        Math.max(rest[a]!, rest[b]!, rest[c]!) < x - reach ||
        Math.min(rest[a + 1]!, rest[b + 1]!, rest[c + 1]!) > y + reach ||
        Math.max(rest[a + 1]!, rest[b + 1]!, rest[c + 1]!) < y - reach ||
        Math.min(rest[a + 2]!, rest[b + 2]!, rest[c + 2]!) > z + reach ||
        Math.max(rest[a + 2]!, rest[b + 2]!, rest[c + 2]!) < z - reach
      ) continue;
      near.push(a / 3, b / 3, c / 3);
    }
    return Uint32Array.from(near);
  }

  function measure(
    set: IHumanLashSet,
    positions: ArrayLike<number>,
    shafts: IHumanLashShafts,
    globe?: IHumanLashObstacle,
  ): IHumanLashMeasurement {
    if (positions.length !== rest.length)
      throw new Error("Lash inspection needs the skin generation it was prepared for");
    const rings: number = set.segments + 1;
    const points: Float64Array = shafts.points;
    if (points.length !== 3 * rings * set.count)
      throw new RangeError("Lash shafts do not match the set");
    const roots: IHumanLashRoot[] = [
      ...set.rows[0].roots,
      ...set.rows[1].roots,
    ];
    let attachment: number = 0;
    roots.forEach((root: IHumanLashRoot, lash: number): void => {
      const start: number = 3 * rings * lash;
      const on: AutoMovieVector3Tuple = readHumanLashSeat(positions, root);
      attachment = Math.max(attachment, AutoMovieGeometryMath.hypot(
        points[start]! - on[0], points[start + 1]! - on[1], points[start + 2]! - on[2],
      ));
    });
    const upper: number = set.rows[0].roots.length;
    const lengths: [number, number] = [longest(0, upper), longest(upper, set.count)];
    const length: number = Math.max(...lengths);
    let lid = lids[set.side];
    if (!lid || lid.rows !== set.rows || lid.vertices !== set.vertices || lid.length !== length) {
      const faces = select(set.side, roots, length);
      const extra = new Set(refresh ? faces : []);
      for (const vertex of set.vertices) extra.delete(vertex);
      lid = { rows: set.rows, vertices: set.vertices, length, faces, extra: Uint32Array.from(extra).sort() };
      lids[set.side] = lid;
    }
    if (lid.extra.length) refresh?.(lid.extra);
    const lidCrossings: number = crossings(
      caster(positions, lid.faces),
      ROOT_CONTACT,
    );
    let globeCrossings: number | null = null;
    let globeClearance: number | null = null;
    let globeSurfaceClearance: number | null = null;
    if (globe !== undefined) {
      globeCrossings = crossings(caster(globe.positions, globe.indices), 0);
      [globeClearance, globeSurfaceClearance] = clearance(globe.positions);
    }
    const [rowClearance, rowContacts]: [number, number] = separate(upper);
    return {
      side: set.side,
      lashes: set.count,
      attachment,
      lidCrossings,
      globeCrossings,
      globeClearance,
      globeSurfaceClearance,
      rowClearance,
      rowContacts,
      longest: lengths,
    };

    function crossings(
      target: IAutoMovieMeshRayCaster | null,
      contact: number,
    ): number {
      let count: number = 0;
      if (target === null) return count;
      for (let lash: number = 0; lash < set.count; ++lash)
        for (let k: number = 0; k < set.segments; ++k) {
          const p: number = 3 * (rings * lash + k);
          const direction: number[] = [
            points[p + 3]! - points[p]!,
            points[p + 4]! - points[p + 1]!,
            points[p + 5]! - points[p + 2]!,
          ];
          const length: number = AutoMovieGeometryMath.hypot(
            direction[0]!,
            direction[1]!,
            direction[2]!,
          );
          const from: number = k === 0 ? contact : 0;
          if (length > from &&
              target.blocked([points[p]!, points[p + 1]!, points[p + 2]!], direction, length, from))
            ++count;
        }
      return count;
    }

    function clearance(globePositions: ArrayLike<number>): [number, number] {
      let cx: number = 0;
      let cy: number = 0;
      let cz: number = 0;
      const n: number = globePositions.length / 3;
      for (let i: number = 0; i < globePositions.length; i += 3) {
        cx += globePositions[i]! / n;
        cy += globePositions[i + 1]! / n;
        cz += globePositions[i + 2]! / n;
      }
      let radius: number = 0;
      for (let i: number = 0; i < globePositions.length; i += 3)
        radius = Math.max(radius, AutoMovieGeometryMath.hypot(
          globePositions[i]! - cx, globePositions[i + 1]! - cy, globePositions[i + 2]! - cz,
        ));
      let least: number = Infinity;
      let surface: number = Infinity;
      for (let lash = 0; lash < set.count; ++lash)
        for (let k = 0; k < set.segments; ++k) {
          const i = 3 * (lash * rings + k);
          const x = points[i]! - cx;
          const y = points[i + 1]! - cy;
          const z = points[i + 2]! - cz;
          const dx = points[i + 3]! - points[i]!;
          const dy = points[i + 4]! - points[i + 1]!;
          const dz = points[i + 5]! - points[i + 2]!;
          const square = dx * dx + dy * dy + dz * dz;
          const t = square === 0 ? 0 : Math.min(1, Math.max(0, -(x * dx + y * dy + z * dz) / square));
          const gap = AutoMovieGeometryMath.hypot(x + t * dx, y + t * dy, z + t * dz) - radius;
          least = Math.min(least, gap);
          surface = Math.min(surface, gap - roots[lash]!.radius);
        }
      return [least, surface];
    }

    function separate(upper: number): [number, number] {
      const low: Float64Array = new Float64Array(3 * set.count).fill(Infinity);
      const high: Float64Array = new Float64Array(3 * set.count).fill(
        -Infinity,
      );
      for (let lash: number = 0; lash < set.count; ++lash)
        for (let k: number = 0; k < rings; ++k)
          for (let axis: number = 0; axis < 3; ++axis) {
            const value: number = points[3 * (rings * lash + k) + axis]!;
            low[3 * lash + axis] = Math.min(low[3 * lash + axis]!, value);
            high[3 * lash + axis] = Math.max(high[3 * lash + axis]!, value);
          }
      let least: number = Infinity;
      let contacts: number = 0;
      for (let i: number = 0; i < upper; ++i)
        for (let j: number = upper; j < set.count; ++j) {
          const reach: number = roots[i]!.radius + roots[j]!.radius;
          let gap: number = 0;
          for (let axis: number = 0; axis < 3; ++axis) {
            const apart: number = Math.max(
              low[3 * j + axis]! - high[3 * i + axis]!,
              low[3 * i + axis]! - high[3 * j + axis]!,
              0,
            );
            gap += apart * apart;
          }
          // The boxes' separation bounds every piece pair's from below.
          const bound: number = Math.sqrt(gap) - reach;
          if (bound > 0 && bound >= least) continue;
          for (let k: number = 0; k < set.segments; ++k)
            for (let m: number = 0; m < set.segments; ++m) {
              const distance: number = AutoMovieGeometryMath.segmentSegmentDistance(
                point(i, k), point(i, k + 1), point(j, m), point(j, m + 1),
              ) - reach;
              least = Math.min(least, distance);
              if (distance < 0) ++contacts;
            }
        }
      return [least, contacts];
    }

    function point(lash: number, k: number): IAutoMovieVector3 {
      const p: number = 3 * (rings * lash + k);
      return { x: points[p]!, y: points[p + 1]!, z: points[p + 2]! };
    }

    function longest(from: number, to: number): number {
      let most: number = 0;
      for (let lash: number = from; lash < to; ++lash) {
        let length: number = 0;
        for (let k: number = 0; k < set.segments; ++k) {
          const p: number = 3 * (rings * lash + k);
          length += AutoMovieGeometryMath.hypot(
            points[p + 3]! - points[p]!, points[p + 4]! - points[p + 1]!, points[p + 5]! - points[p + 2]!,
          );
        }
        most = Math.max(most, length);
      }
      return most;
    }
  }
}

/**
 * Travel along a first piece within which a hit is its own root, metres;
 * far below a lash radius and far above binary64 roundoff at a metre.
 */
const ROOT_CONTACT: number = 1e-9;

/** A ray caster over the current corners of the given triangles, or null for none. */
function caster(
  positions: ArrayLike<number>,
  triangles: ArrayLike<number>,
): IAutoMovieMeshRayCaster | null {
  if (triangles.length === 0) return null;
  const local: Map<number, number> = new Map();
  const corners: number[] = [];
  const faces: number[] = [];
  for (let i: number = 0; i < triangles.length; ++i) {
    const index: number = triangles[i]!;
    let slot: number | undefined = local.get(index);
    if (slot === undefined) {
      slot = local.size;
      local.set(index, slot);
      corners.push(
        positions[3 * index]!,
        positions[3 * index + 1]!,
        positions[3 * index + 2]!,
      );
    }
    faces.push(slot);
  }
  return AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(
    { positions: corners, indices: faces, normals: null, uvs: null, skin: null },
    "indexed",
  );
}
