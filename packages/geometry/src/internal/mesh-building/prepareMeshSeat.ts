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
import { addScaled } from "../vectors/vector3";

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
  return (mesh, { position, rotation }) => {
    if (mesh.skin !== null)
      throw new Error("A shape laid on a surface cannot follow a skin as well.");
    const right: IAutoMovieVector3 = rotateVector(rotation, { x: 1, y: 0, z: 0 });
    const up: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 1, z: 0 });
    const ahead: IAutoMovieVector3 = rotateVector(rotation, { x: 0, y: 0, z: 1 });
    const back: readonly number[] = [-ahead.x, -ahead.y, -ahead.z];
    // No point of the surface is farther from the site, so every ray starts ahead of all of it.
    let reach: number = 0;
    for (let i: number = 0; i < surface.positions.length; i += 3)
      reach = Math.max(reach, hypotBinary64(
        surface.positions[i]! - position.x,
        surface.positions[i + 1]! - position.y,
        surface.positions[i + 2]! - position.z,
      ));
    const start: number = 2 * reach;

    if (heightAt(0, 0) === null) return null;
    const count: number = mesh.positions.length / 3;
    const positions: number[] = [];
    for (let i: number = 0; i < count; ++i)
      positions.push(...seat(i, 0, 0, 0));
    return {
      ...mesh,
      positions,
      normals: null,
      ...(mesh.targets && { targets: mesh.targets.map(target) }),
    };

    /** The way of the listed points from the laid shape to the laid target. */
    function target(source: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget {
      const moved: number[] = [];
      for (let entry: number = 0; entry < source.positions.length / 3; ++entry) {
        const vertex: number = source.indices?.[entry] ?? entry;
        const laid: readonly number[] = seat(
          vertex,
          source.positions[3 * entry]!,
          source.positions[3 * entry + 1]!,
          source.positions[3 * entry + 2]!,
        );
        for (const axis of [0, 1, 2])
          moved.push(laid[axis]! - positions[3 * vertex + axis]!);
      }
      return { ...source, positions: moved, normals: null };
    }

    /** One vertex, displaced in the frame of the site, on the surface. */
    function seat(vertex: number, dx: number, dy: number, dz: number): readonly number[] {
      let x: number = mesh.positions[3 * vertex]! + dx;
      let y: number = mesh.positions[3 * vertex + 1]! + dy;
      let height: number | null = heightAt(x, y);
      if (height === null) {
        const [wantedX, wantedY]: readonly [number, number] = [x, y];
        [x, y] = [0, 0];
        height = heightAt(0, 0)!;
        let inside: number = 0;
        let outside: number = 1;
        for (let step: number = 0; step < SILHOUETTE_STEPS; ++step) {
          const share: number = (inside + outside) / 2;
          const met: number | null = heightAt(wantedX * share, wantedY * share);
          if (met === null) outside = share;
          else {
            inside = share;
            [x, y, height] = [wantedX * share, wantedY * share, met];
          }
        }
      }
      const { x: px, y: py, z: pz }: IAutoMovieVector3 = place(
        x,
        y,
        height + mesh.positions[3 * vertex + 2]! + dz,
      );
      return [px, py, pz];
    }

    /** Height over the plane of the site at which the surface is first met from ahead. */
    function heightAt(x: number, y: number): number | null {
      const { x: ox, y: oy, z: oz }: IAutoMovieVector3 = place(x, y, start);
      const travel: number | null = caster.nearest([ox, oy, oz], back, 2 * start);
      return travel === null ? null : start - travel;
    }

    function place(x: number, y: number, z: number): IAutoMovieVector3 {
      return addScaled(addScaled(addScaled(position, right, x), up, y), ahead, z);
    }
  };
}

/**
 * Halvings toward the edge of the surface. They leave a point within 1 / 2^16 of its distance to
 * the site, which is below a pixel for a shape that fills any picture.
 */
const SILHOUETTE_STEPS: number = 16;
