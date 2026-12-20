import { AutoMovieCoreGeometry } from "@automovie/core";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMeshRayCaster,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLashRoot } from "../../../internal/eyelashes/IHumanLashRoot";
import type { IHumanLashSet } from "../../../internal/eyelashes/IHumanLashSet";
import type { IHumanLashShafts } from "../../../internal/eyelashes/IHumanLashShafts";
import type { IHumanLashSkin } from "../../../internal/eyelashes/IHumanLashSkin";
import { readHumanLashFrame } from "../../../internal/eyelashes/readHumanLashFrame";
import type { IPreparedMeshBuffers } from "../../../internal/skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../../../internal/skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanLashMeasurement } from "./IHumanLashMeasurement";
import type { IHumanLashObstacle } from "./IHumanLashObstacle";

/**
 * Prepare measurements of posed lashes against the posed skin.
 *
 * The lid triangles of each eye are the rest triangles with every corner
 * within `LID_REACH` of its globe centre, selected once. Each measurement
 * reads the current positions of those triangles, so it follows blinks,
 * correctives and head motion. Shaft pieces are cast against them through
 * the core ray caster; the first piece starts on its own ciliary edge, so a
 * hit within `ROOT_CONTACT` of the root is the root itself. Upper and lower
 * shafts are compared piece by piece at root radius after a box screen.
 *
 * @param skin The rest generation the sets were bound to.
 * @returns A measurement of one set on its current skin and globe.
 */
export function prepareHumanLashInspection(
  skin: IHumanLashSkin,
): (
  set: IHumanLashSet,
  positions: ArrayLike<number>,
  shafts: IHumanLashShafts,
  globe?: IHumanLashObstacle,
) => IHumanLashMeasurement {
  const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const rest: ArrayLike<number> = buffers?.positions ?? skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = buffers?.indices ??
    skin.bodyMesh.indices;
  if (!indices) throw new Error("Lash inspection needs an indexed skin");
  const lids: Record<"left" | "right", Uint32Array> = {
    left: select("leftEye"),
    right: select("rightEye"),
  };
  return measure;

  function select(bone: "leftEye" | "rightEye"): Uint32Array {
    const frame: IAutoMovieResolvedBone | undefined = skin.restBones.find(
      (entry: IAutoMovieResolvedBone): boolean => entry.bone === bone,
    );
    if (frame === undefined) return new Uint32Array();
    const { x, y, z }: IAutoMovieVector3 = frame.worldPosition;
    const near: number[] = [];
    for (let offset: number = 0; offset + 2 < indices!.length; offset += 3) {
      let inside: boolean = true;
      for (let corner: number = 0; corner < 3 && inside; ++corner) {
        const v: number = 3 * indices![offset + corner]!;
        inside =
          Math.hypot(rest[v]! - x, rest[v + 1]! - y, rest[v + 2]! - z) <= LID_REACH;
      }
      if (inside)
        near.push(indices![offset]!, indices![offset + 1]!, indices![offset + 2]!);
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
    const frame: Float64Array = new Float64Array(12);
    let attachment: number = 0;
    let tangent: number = 0;
    let plane: number = 0;
    roots.forEach((root: IHumanLashRoot, lash: number): void => {
      const a: IAutoMovieVector3 = vertex(positions, root.edge[1]);
      const b: IAutoMovieVector3 = vertex(positions, root.edge[2]);
      const c: IAutoMovieVector3 = vertex(positions, root.shelf);
      const start: number = 3 * rings * lash;
      attachment = Math.max(attachment, AutoMovieGeometryMath.preparePointSegmentDistance(a, b)({
        x: points[start]!, y: points[start + 1]!, z: points[start + 2]!,
      }));
      if (!(readHumanLashFrame(positions, root, frame) > 0))
        throw new Error(`The ${root.side} ${root.row} lash ${root.order} has a degenerate posed margin`);
      const e: IAutoMovieVector3 = unit({ x: b.x - a.x, y: b.y - a.y, z: b.z - a.z });
      const n: IAutoMovieVector3 = unit(cross(
        { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z },
        { x: c.x - a.x, y: c.y - a.y, z: c.z - a.z },
      ));
      const along: number = frame[3]! * e.x + frame[4]! * e.y + frame[5]! * e.z;
      const off: number = frame[3]! * n.x + frame[4]! * n.y + frame[5]! * n.z;
      tangent = Math.max(tangent, Math.acos(Math.min(1, Math.max(-1, along))));
      plane = Math.max(plane, Math.asin(Math.min(1, Math.abs(off))));
    });
    const lidCrossings: number = crossings(
      caster(positions, lids[set.side]),
      ROOT_CONTACT,
    );
    let globeCrossings: number | null = null;
    let globeClearance: number | null = null;
    if (globe !== undefined) {
      globeCrossings = crossings(caster(globe.positions, globe.indices), 0);
      globeClearance = clearance(globe.positions);
    }
    const upper: number = set.rows[0].roots.length;
    const [rowClearance, rowContacts]: [number, number] = separate(upper);
    return {
      side: set.side,
      lashes: set.count,
      attachment,
      tangent,
      plane,
      lidCrossings,
      globeCrossings,
      globeClearance,
      rowClearance,
      rowContacts,
      longest: [longest(0, upper), longest(upper, set.count)],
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
          const length: number = Math.hypot(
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

    function clearance(globePositions: ArrayLike<number>): number {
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
        radius = Math.max(radius, Math.hypot(
          globePositions[i]! - cx, globePositions[i + 1]! - cy, globePositions[i + 2]! - cz,
        ));
      let least: number = Infinity;
      for (let i: number = 0; i < points.length; i += 3)
        least =
          Math.min(least, Math.hypot(points[i]! - cx, points[i + 1]! - cy, points[i + 2]! - cz) - radius);
      return least;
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
          length += Math.hypot(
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
 * ESTIMATE: reach of the lid triangles from the globe centre, metres. A
 * margin lies about 13 mm from the centre and the longest admitted lash is
 * 15 mm.
 */
const LID_REACH: number = 0.03;

/**
 * Travel along a first piece within which a hit is its own root, metres;
 * far below a lash radius and far above binary64 roundoff at a metre.
 */
const ROOT_CONTACT: number = 1e-9;

function vertex(
  positions: ArrayLike<number>,
  index: number,
): IAutoMovieVector3 {
  return {
    x: positions[3 * index]!,
    y: positions[3 * index + 1]!,
    z: positions[3 * index + 2]!,
  };
}

function cross(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function unit(v: IAutoMovieVector3): IAutoMovieVector3 {
  const length: number = Math.hypot(v.x, v.y, v.z);
  if (!(length > 0 &&
    Number.isFinite(length)))
    throw new Error("Degenerate posed lash margin triangle");
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}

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
  return AutoMovieCoreGeometry.createMeshRayCaster(
    { positions: corners, indices: faces, normals: null, uvs: null, skin: null },
    "indexed",
  );
}
