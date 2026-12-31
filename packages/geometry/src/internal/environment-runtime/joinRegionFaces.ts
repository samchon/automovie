import type {
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { cross, dot, normalize, subtract } from "../vectors/vector3";
import type { IRoomFace } from "./IRoomFace";
import { collisionIndex } from "./collisionIndex";
import { measureFaceArea3d } from "./measureFaceArea3d";

interface IBoundedFace {
  readonly index: number;
  readonly group: 0 | 1;
  readonly face: IRoomFace;
  readonly bounds: IAutoMovieWorldBounds;
}

/**
 * Join two sets of inward-facing sub-region faces (such as an extruded room and
 * a swept passage) where they meet on coplanar opposite-normal boundaries (#8812).
 *
 * Uses `collisionIndex` so only spatially touching faces are compared, cutting
 * shared junction polygons out of both faces so the joined region encloses one
 * continuous volume without internal dividing walls. Two faces share a plane when
 * every corner of one lies within the weld distance of both sets from the other's plane.
 */
export function joinRegionFaces(
  groupA: readonly IRoomFace[],
  groupB: readonly IRoomFace[],
): IRoomFace[] {
  if (groupA.length === 0) return [...groupB];
  if (groupB.length === 0) return [...groupA];

  const weld: number = placeWeldDistance([...groupA, ...groupB].flatMap((face) => face.outline));
  const boundedB: IBoundedFace[] = groupB.map((face, index) => ({
    index,
    group: 1,
    face,
    bounds: faceBounds(face, weld),
  }));
  const queryB = collisionIndex(boundedB);

  const cutsA: Map<number, IRoomFace[]> = new Map();
  const cutsB: Map<number, IRoomFace[]> = new Map();

  for (let i = 0; i < groupA.length; ++i) {
    const faceA: IRoomFace = groupA[i]!;
    const boundsA: IAutoMovieWorldBounds = faceBounds(faceA, weld);
    const candidates: readonly IBoundedFace[] = queryB(boundsA);

    for (const cand of candidates) {
      const faceB: IRoomFace = cand.face;
      // Only join coplanar faces with opposing inward normals (touching from opposite sides).
      if (dot(faceA.normal, faceB.normal) >= 0) continue;
      if (faceA.outline.length < 3 || faceB.outline.length < 3) continue;
      const origin: IAutoMovieVector3 = faceA.outline[0]!;
      if (faceB.outline.some((p) => Math.abs(dot(subtract(p, origin), faceA.normal)) > weld))
        continue;

      // A minus (A intersect B) is A minus B. Keep the complete opposite face,
      // including the islands left under holes in a shared junction.
      const listA = cutsA.get(i) ?? [];
      listA.push(faceB);
      cutsA.set(i, listA);
      const listB = cutsB.get(cand.index) ?? [];
      listB.push(faceA);
      cutsB.set(cand.index, listB);
    }
  }

  const out: IRoomFace[] = [];
  for (let i = 0; i < groupA.length; ++i) {
    const face = groupA[i]!;
    const cuts = cutsA.get(i);
    if (!cuts) out.push(face);
    else out.push(...subtractJunctions(face, cuts, weld));
  }
  for (let i = 0; i < groupB.length; ++i) {
    const face = groupB[i]!;
    const cuts = cutsB.get(i);
    if (!cuts) out.push(face);
    else out.push(...subtractJunctions(face, cuts, weld));
  }
  return out;
}

function subtractJunctions(
  face: IRoomFace,
  junctions: readonly IRoomFace[],
  weld: number,
): IRoomFace[] {
  const basis = planeBasis(face.outline[0]!, face.normal);
  const baseReg: IAutoMoviePlanarRegion = toPlanarRegion(face, basis);
  const cutRegs = junctions.map((other) => toPlanarRegion(other, basis));
  const diff = combinePlanarRegions([baseReg], cutRegs, "difference");
  if (!diff.success || !diff.value) return [face];

  const pieces: IRoomFace[] = [];
  for (let idx = 0; idx < diff.value.length; ++idx) {
    const region = diff.value[idx]!;
    // Two edges that rounding parts leave a strip no wider than the weld distance.
    const rim: number = region.outer.reduce((sum, p, i, { length }) => {
      const q: IAutoMovieVector2 = region.outer[(i + 1) % length]!;
      return sum + hypotBinary64(q.x - p.x, q.y - p.y);
    }, 0);
    if (Math.abs(measurePlanarArea(region.outer)) <= weld * rim) continue;
    let outline: IAutoMovieVector3[] = region.outer.map((p) =>
      fromPlanar(p, basis),
    );
    if (measureFaceArea3d(outline, face.normal) < 0) outline = outline.reverse();
    const holes: IAutoMovieVector3[][] = (region.holes ?? []).map((h) => {
      const mapped: IAutoMovieVector3[] = h.map((p) => fromPlanar(p, basis));
      return measureFaceArea3d(mapped, face.normal) > 0
        ? mapped.reverse()
        : mapped;
    });
    pieces.push({
      ...face,
      id: idx === 0 ? face.id : `${face.id}/${idx + 1}`,
      outline,
      holes,
    });
  }
  return pieces;
}

interface IPlaneBasis {
  readonly origin: IAutoMovieVector3;
  readonly right: IAutoMovieVector3;
  readonly up: IAutoMovieVector3;
}

function planeBasis(
  origin: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): IPlaneBasis {
  const seed: IAutoMovieVector3 =
    Math.abs(normal.y) < 0.5 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
  const right: IAutoMovieVector3 = normalize(cross(seed, normal));
  const up: IAutoMovieVector3 = cross(normal, right);
  return { origin, right, up };
}

function toPlanar(
  p: IAutoMovieVector3,
  basis: IPlaneBasis,
): IAutoMovieVector2 {
  const d: IAutoMovieVector3 = subtract(p, basis.origin);
  return { x: dot(d, basis.right), y: dot(d, basis.up) };
}

function fromPlanar(
  p: IAutoMovieVector2,
  basis: IPlaneBasis,
): IAutoMovieVector3 {
  return {
    x: basis.origin.x + basis.right.x * p.x + basis.up.x * p.y,
    y: basis.origin.y + basis.right.y * p.x + basis.up.y * p.y,
    z: basis.origin.z + basis.right.z * p.x + basis.up.z * p.y,
  };
}

function toPlanarRegion(
  face: IRoomFace,
  basis: IPlaneBasis,
): IAutoMoviePlanarRegion {
  const outerRaw: IAutoMovieVector2[] = face.outline.map((p) =>
    toPlanar(p, basis),
  );
  const outer: IAutoMovieVector2[] =
    measurePlanarArea(outerRaw) >= 0 ? outerRaw : [...outerRaw].reverse();
  const holes: IAutoMovieVector2[][] = face.holes.map((h) => {
    const pts: IAutoMovieVector2[] = h.map((p) => toPlanar(p, basis));
    return measurePlanarArea(pts) <= 0 ? pts : [...pts].reverse();
  });
  return { outer, ...(holes.length ? { holes } : {}) };
}

function faceBounds(face: IRoomFace, weld: number): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const p of face.outline) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (p.z > maxZ) maxZ = p.z;
  }
  const pad: number = weld * 2;
  return {
    min: { x: minX - pad, y: minY - pad, z: minZ - pad },
    max: { x: maxX + pad, y: maxY + pad, z: maxZ + pad },
  };
}
