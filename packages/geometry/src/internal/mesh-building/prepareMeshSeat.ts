import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { createMeshRayCaster } from "../mesh-ray-query/createMeshRayCaster";
import { rotateVector } from "../rotation/quaternion";

const UNIT_X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UNIT_Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const UNIT_Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Prepare a surface on which flat drawn shapes are laid, such as a painted eye, a dial or a
 * badge, together with the shapes into which they change.
 *
 * It is a shrinkwrap by projection along one axis. The shape is given in the frame of its site:
 * `x` and `y` lie across the surface, and `z` is the height above it. Each point is moved along
 * the frame's `z` until it stands at its height over the first place that is met from ahead. A
 * point beside the surface is first drawn in toward the site, along the straight line, to the
 * last place that the surface still supports.
 *
 * Each morph target is laid the same way at its full weight and stored as the difference to the
 * laid shape. Between the two a point goes straight, so over a curved surface it dips below its
 * height by the sagitta of its way. A height above that sagitta keeps the shape in sight.
 *
 * @param surface Triangles in the frame in which the sites are given. It is only read.
 * @returns A function that lays one shape. Its answer is in the frame of the surface, without
 *   normals because the shape is bent, and `null` where the site itself sees no surface.
 */
export function prepareMeshSeat(
  surface: IAutoMovieMesh,
): (mesh: IAutoMovieMesh, site: IAutoMovieRigidTransform) => IAutoMovieMesh | null {
  const caster: IAutoMovieDetailedMeshRayCaster = createMeshRayCaster(surface);
  // Precompute surface AABB once so each seat() bounds ray start in O(1) without rescanning surface.positions.
  const srcPos: ArrayLike<number> = surface.positions;
  const hasSurface: boolean = srcPos.length >= 3;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < srcPos.length; i += 3) {
    const x: number = srcPos[i]!;
    const y: number = srcPos[i + 1]!;
    const z: number = srcPos[i + 2]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  return (mesh, { position, rotation }) => {
    if (mesh.skin !== null)
      throw new Error("A shape laid on a surface cannot follow a skin as well.");
    const right: IAutoMovieVector3 = rotateVector(rotation, UNIT_X);
    const up: IAutoMovieVector3 = rotateVector(rotation, UNIT_Y);
    const ahead: IAutoMovieVector3 = rotateVector(rotation, UNIT_Z);
    const rx: number = right.x;
    const ry: number = right.y;
    const rz: number = right.z;
    const ux: number = up.x;
    const uy: number = up.y;
    const uz: number = up.z;
    const ax: number = ahead.x;
    const ay: number = ahead.y;
    const az: number = ahead.z;
    const px0: number = position.x;
    const py0: number = position.y;
    const pz0: number = position.z;
    const back: readonly [number, number, number] = [-ax, -ay, -az];
    const rayOrigin: [number, number, number] = [0, 0, 0];
    // No point of the surface AABB is farther from the site, so every ray starts ahead of all of it.
    let reach: number = 0;
    if (hasSurface) {
      const dx: number = Math.max(Math.abs(minX - px0), Math.abs(maxX - px0));
      const dy: number = Math.max(Math.abs(minY - py0), Math.abs(maxY - py0));
      const dz: number = Math.max(Math.abs(minZ - pz0), Math.abs(maxZ - pz0));
      reach = hypotBinary64(dx, dy, dz);
    }
    const start: number = 2 * reach;
    const maxTravel: number = 2 * start;

    const centerHeight: number | null = heightAt(0, 0);
    if (centerHeight === null) return null;
    const count: number = mesh.positions.length / 3;
    const positions: number[] = new Array<number>(count * 3);
    for (let i: number = 0; i < count; ++i)
      seatInto(i, 0, 0, 0, positions, 3 * i);
    return {
      ...mesh,
      positions,
      normals: null,
      ...(mesh.targets && { targets: mesh.targets.map(target) }),
    };

    /** The way of the listed points from the laid shape to the laid target. */
    function target(source: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget {
      const entryCount: number = source.positions.length / 3;
      const moved: number[] = new Array<number>(entryCount * 3);
      for (let entry: number = 0; entry < entryCount; ++entry) {
        const vertex: number = source.indices?.[entry] ?? entry;
        const e3: number = 3 * entry;
        seatInto(
          vertex,
          source.positions[e3]!,
          source.positions[e3 + 1]!,
          source.positions[e3 + 2]!,
          moved,
          e3,
        );
        const v3: number = 3 * vertex;
        moved[e3] = moved[e3]! - positions[v3]!;
        moved[e3 + 1] = moved[e3 + 1]! - positions[v3 + 1]!;
        moved[e3 + 2] = moved[e3 + 2]! - positions[v3 + 2]!;
      }
      return { ...source, positions: moved, normals: null };
    }

    /** One vertex, displaced in the frame of the site, written on the surface. */
    function seatInto(
      vertex: number,
      dx: number,
      dy: number,
      dz: number,
      out: number[],
      outOffset: number,
    ): void {
      const v3: number = 3 * vertex;
      let x: number = mesh.positions[v3]! + dx;
      let y: number = mesh.positions[v3 + 1]! + dy;
      let height: number | null = heightAt(x, y);
      if (height === null) {
        const wantedX: number = x;
        const wantedY: number = y;
        x = 0;
        y = 0;
        height = centerHeight!;
        let inside: number = 0;
        let outside: number = 1;
        for (let step: number = 0; step < SILHOUETTE_STEPS; ++step) {
          const share: number = (inside + outside) / 2;
          const met: number | null = heightAt(wantedX * share, wantedY * share);
          if (met === null) outside = share;
          else {
            inside = share;
            x = wantedX * share;
            y = wantedY * share;
            height = met;
          }
        }
      }
      const z: number = height + mesh.positions[v3 + 2]! + dz;
      out[outOffset] = px0 + rx * x + ux * y + ax * z;
      out[outOffset + 1] = py0 + ry * x + uy * y + ay * z;
      out[outOffset + 2] = pz0 + rz * x + uz * y + az * z;
    }

    /** Height over the plane of the site at which the surface is first met from ahead. */
    function heightAt(x: number, y: number): number | null {
      rayOrigin[0] = px0 + rx * x + ux * y + ax * start;
      rayOrigin[1] = py0 + ry * x + uy * y + ay * start;
      rayOrigin[2] = pz0 + rz * x + uz * y + az * start;
      const travel: number | null = caster.nearest(rayOrigin, back, maxTravel);
      return travel === null ? null : start - travel;
    }
  };
}

/**
 * Halvings toward the edge of the surface. They leave a point within 1 / 2^16 of its distance to
 * the site, which is below a pixel for a shape that fills any picture.
 */
const SILHOUETTE_STEPS: number = 16;
