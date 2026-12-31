import type {
  IAutoMovieModel,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { createMeshWindingQuery } from "../mesh-winding/createMeshWindingQuery";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { tessellate } from "../primitive-meshing/tessellate";
import { inverse, preparePoint } from "../rigid-transforms/rigidTransform";
import { identity } from "../rigid-transforms/transform/identity";
import { isClosedOrientedMesh } from "../vessel-contents/isClosedOrientedMesh";

const EPS: number = 1e-12;

interface ISolidPartChecker {
  readonly contains: (pointInModelRest: IAutoMovieVector3) => boolean;
}

/**
 * Prepare a drawn model once per prototype for `roomViews`: emits the exact
 * rest-space occlusion triangles (reading `scene.parts` once) and builds
 * per-part exact solid occupancy testers for closed solids only (#8836).
 *
 * - Open meshes (checked via `isClosedOrientedMesh`) and `plane` primitives
 *   still emit occlusion triangles but never mark interior occupancy.
 * - Multi-part models OR their closed parts independently (no whole-AABB veto)
 *   while preserving nested cavity shells inside any single closed mesh part.
 * - Closed mesh winding queries (`createMeshWindingQuery(mesh, true)`) are
 *   instantiated lazily on the first candidate point that enters the part's
 *   local AABB.
 */
export function prepareRoomScene(
  scene: Pick<IAutoMovieModel, "id" | "parts">,
  missing: (part: string) => void,
): prepareRoomScene.IPrepared {
  const triangles: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3][] = [];
  const checkers: ISolidPartChecker[] = [];

  for (const { id, geometry, transform } of scene.parts) {
    if (geometry.type !== "mesh" && geometry.type !== "primitive") {
      missing(id);
      continue;
    }

    const pose = transform ?? identity();
    const toModel = preparePoint({
      position: pose.translation,
      rotation: pose.rotation,
    });
    const sx: number = pose.scale.x;
    const sy: number = pose.scale.y;
    const sz: number = pose.scale.z;

    if (geometry.type === "mesh") {
      const mesh = geometry.mesh;
      const { positions, indices } = mesh;
      const vertices: IAutoMovieVector3[] = [];
      for (let i: number = 0; i < positions.length; i += 3) {
        vertices.push(
          toModel({
            x: positions[i]! * sx,
            y: positions[i + 1]! * sy,
            z: positions[i + 2]! * sz,
          }),
        );
      }
      for (let i: number = 0; i < (indices?.length ?? vertices.length); i += 3) {
        triangles.push([
          vertices[indices?.[i] ?? i]!,
          vertices[indices?.[i + 1] ?? i + 1]!,
          vertices[indices?.[i + 2] ?? i + 2]!,
        ]);
      }

      if (sx !== 0 && sy !== 0 && sz !== 0 && positions.length >= 9) {
        const triIndices = triangleIndicesOf(mesh, `roomViews part "${id}"`);
        if (isClosedOrientedMesh(positions, triIndices)) {
          const localBounds: IAutoMovieWorldBounds = boundsOfPositions(positions);
          const pad: number =
            EPS *
            Math.max(
              1,
              Math.abs(localBounds.min.x),
              Math.abs(localBounds.max.x),
              Math.abs(localBounds.min.y),
              Math.abs(localBounds.max.y),
              Math.abs(localBounds.min.z),
              Math.abs(localBounds.max.z),
            );
          const toPart = preparePoint(
            inverse({ position: pose.translation, rotation: pose.rotation }),
          );
          let query:
            | ((point: readonly number[]) => { readonly surface: boolean; readonly inside: boolean })
            | null = null;
          checkers.push({
            contains: (pointInModelRest: IAutoMovieVector3): boolean => {
              const pPart: IAutoMovieVector3 = toPart(pointInModelRest);
              const lx: number = pPart.x / sx;
              const ly: number = pPart.y / sy;
              const lz: number = pPart.z / sz;
              if (
                lx < localBounds.min.x - pad ||
                lx > localBounds.max.x + pad ||
                ly < localBounds.min.y - pad ||
                ly > localBounds.max.y + pad ||
                lz < localBounds.min.z - pad ||
                lz > localBounds.max.z + pad
              ) {
                return false;
              }
              query ??= createMeshWindingQuery(mesh, true);
              const classify = query;
              const cls = classify([lx, ly, lz]);
              return cls.inside || cls.surface;
            },
          });
        }
      }
    } else {
      const shape: IAutoMoviePrimitiveShape = geometry.shape;
      const { positions, indices } = tessellate(shape);
      const vertices: IAutoMovieVector3[] = [];
      for (let i: number = 0; i < positions.length; i += 3) {
        vertices.push(
          toModel({
            x: positions[i]! * sx,
            y: positions[i + 1]! * sy,
            z: positions[i + 2]! * sz,
          }),
        );
      }
      for (let i: number = 0; i < (indices?.length ?? vertices.length); i += 3) {
        triangles.push([
          vertices[indices?.[i] ?? i]!,
          vertices[indices?.[i + 1] ?? i + 1]!,
          vertices[indices?.[i + 2] ?? i + 2]!,
        ]);
      }

      if (sx !== 0 && sy !== 0 && sz !== 0 && isSolidPrimitive(shape)) {
        const toPart = preparePoint(
          inverse({ position: pose.translation, rotation: pose.rotation }),
        );
        checkers.push({
          contains: (pointInModelRest: IAutoMovieVector3): boolean => {
            const pPart: IAutoMovieVector3 = toPart(pointInModelRest);
            return primitiveContainsLocal(
              shape,
              pPart.x / sx,
              pPart.y / sy,
              pPart.z / sz,
            );
          },
        });
      }
    }
  }

  return {
    triangles,
    hasSolids: checkers.length > 0,
    contains: (pointInModelRest: IAutoMovieVector3): boolean => {
      for (const checker of checkers) {
        if (checker.contains(pointInModelRest)) return true;
      }
      return false;
    },
  };
}

function isSolidPrimitive(shape: IAutoMoviePrimitiveShape): boolean {
  if (shape.type === "plane") return false;
  if (shape.type === "box") {
    return shape.width > 0 && shape.height > 0 && shape.depth > 0;
  }
  if (shape.type === "sphere") {
    return shape.radius > 0;
  }
  if (shape.type === "capsule") {
    return shape.radius > 0 && shape.height >= 0;
  }
  return shape.radius > 0 && shape.height > 0;
}

function primitiveContainsLocal(
  shape: IAutoMoviePrimitiveShape,
  x: number,
  y: number,
  z: number,
): boolean {
  if (shape.type === "box") {
    const hx: number = shape.width * 0.5;
    const hy: number = shape.height * 0.5;
    const hz: number = shape.depth * 0.5;
    const pad: number = EPS * Math.max(1, hx, hy, hz);
    return (
      Math.abs(x) <= hx + pad &&
      Math.abs(y) <= hy + pad &&
      Math.abs(z) <= hz + pad
    );
  }
  if (shape.type === "sphere") {
    const r: number = shape.radius + EPS * Math.max(1, shape.radius);
    return x * x + y * y + z * z <= r * r;
  }
  if (shape.type === "capsule") {
    const halfH: number = shape.height * 0.5;
    const cy: number = Math.max(-halfH, Math.min(halfH, y));
    const dy: number = y - cy;
    const r: number = shape.radius + EPS * Math.max(1, shape.radius, halfH);
    return x * x + dy * dy + z * z <= r * r;
  }
  if (shape.type === "cylinder") {
    const halfH: number = shape.height * 0.5;
    const pad: number = EPS * Math.max(1, shape.radius, halfH);
    if (Math.abs(y) > halfH + pad) return false;
    const r: number = shape.radius + pad;
    return x * x + z * z <= r * r;
  }
  if (shape.type === "cone") {
    const halfH: number = shape.height * 0.5;
    const pad: number = EPS * Math.max(1, shape.radius, halfH);
    if (Math.abs(y) > halfH + pad) return false;
    const frac: number = Math.max(0, Math.min(1, (halfH - y) / shape.height));
    const r: number = shape.radius * frac + pad;
    return x * x + z * z <= r * r;
  }
  return false;
}

function boundsOfPositions(positions: ArrayLike<number>): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < positions.length; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}

export namespace prepareRoomScene {
  export interface IPrepared {
    readonly triangles: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3][];
    readonly hasSolids: boolean;
    readonly contains: (pointInModelRest: IAutoMovieVector3) => boolean;
  }
}
