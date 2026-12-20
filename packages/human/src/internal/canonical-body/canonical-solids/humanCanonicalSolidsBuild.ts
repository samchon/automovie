import {
  AutoMovieGeometryPhysicalHullFaces,
  AutoMovieGeometryPhysics,
} from "@automovie/geometry";
import { AutoMovieCoreKinematics } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanCanonicalSolids,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_CANONICAL_SOLIDS_DIGIT } from "./HUMAN_CANONICAL_SOLIDS_DIGIT";
import type { IHumanCanonicalSolidsRun } from "./IHumanCanonicalSolidsRun";

/**
 * Build the convex collision pieces for the stock ring modules in module
 * order. A piece keeps the module's rig carrier and an ordered suffix when
 * its module splits. Centres and centroid-relative points use the canonical
 * axes. Volumes and unit-mass principal moments are in cubic metres and
 * square metres, respectively.
 *
 * @param joints Rest joints keyed by Human joint id and iterated parent
 *   before child, with centres, tip coordinates, radii and supplied foot
 *   heel-plane points in canonical metres.
 * @returns The ring-derived hulls and their mass properties. The profile
 *   supplies the separate hand capsule shapes.
 */
export function humanCanonicalSolidsBuild(
  joints: ReadonlyMap<string, IAutoMovieHumanCanonicalSolids.IJoint>,
): IAutoMovieHumanCanonicalSolids.ISolid[] {
  function tuple(p: IAutoMovieVector3): [number, number, number] {
    return [p.z, p.y, p.x];
  }
  function reflect(p: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: p.z,
      y: p.y,
      z: p.x,
    };
  }
  // Each candidate run owns its hull. Read every ring edge midpoint on that
  // same surface, which can bury an edge even when both of its ends lie on it.
  // For a point query against a convex polyhedron defined by outward unit
  // half-spaces `(normal, offset)` (Christer Ericson, *Real-Time Collision
  // Detection*, 2005, §5.2.3), the signed interior depth equals
  // `max_f (dot(f.normal, p) - f.offset)` and any exterior point has distance
  // >= 0 >= -tolerance. Thus `distance(p, p) >= -tolerance` holds iff at least
  // one face satisfies `dot(f.normal, p) - f.offset >= -tolerance`, matching
  // `prepareReadPhysicalHullFacesPoint` without building segment GJK or flat
  // edge-prism tables for candidate runs.
  function surfaceHull(
    run: IAutoMovieVector3[][],
    points: IAutoMovieVector3[],
  ): IAutoMoviePhysicalHullFaces.IHull | undefined {
    const hull: IAutoMoviePhysicalHullFaces.IHull =
      AutoMovieGeometryPhysicalHullFaces.build(points, false);
    if (hull.buried > hull.tolerance || hull.faces.length === 0)
      return undefined;
    const faces: readonly IAutoMoviePhysicalHullFaces.IFace[] = hull.faces;
    const faceCount: number = faces.length;
    const threshold: number = -hull.tolerance;
    for (let r: number = 0; r < run.length; ++r) {
      const ring: IAutoMovieVector3[] = run[r]!;
      const len: number = ring.length;
      for (let i: number = 0; i < len; ++i) {
        const a: IAutoMovieVector3 = ring[i]!;
        const b: IAutoMovieVector3 = ring[(i + 1) % len]!;
        const mx: number = a.x + (b.x - a.x) * 0.5;
        const my: number = a.y + (b.y - a.y) * 0.5;
        const mz: number = a.z + (b.z - a.z) * 0.5;
        let onSurface: boolean = false;
        for (let f: number = 0; f < faceCount; ++f) {
          const face: IAutoMoviePhysicalHullFaces.IFace = faces[f]!;
          const n: IAutoMovieVector3 = face.normal;
          if (n.x * mx + n.y * my + n.z * mz - face.offset >= threshold) {
            onSurface = true;
            break;
          }
        }
        if (!onSurface) return undefined;
      }
    }
    return hull;
  }
  const solids: IAutoMovieHumanCanonicalSolids.ISolid[] = [];
  for (const module of AutoMovieCoreKinematics.resolveAutoMovieHumanoidRingModules(
    [...joints.entries()].map(
      ([bone, joint]): IAutoMovieResolveHumanoidRingModules.IBone => ({
        bone,
        parent: joint.parent,
        position: tuple(joint.position),
        tip: joint.tip === null ? null : tuple(joint.tip),
        radius: joint.radius,
        ...(joint.section === undefined ? {} : { section: joint.section }),
        ...(joint.wristRadius === undefined ? {} : { wristRadius: joint.wristRadius }),
        ...(joint.heel === undefined ? {} : { heel: tuple(joint.heel) }),
        ...(joint.heelMiddle === undefined ? {} : { heelMiddle: tuple(joint.heelMiddle) }),
        ...(joint.heelBreadth === undefined ? {} : { heelBreadth: joint.heelBreadth }),
        ...(joint.ballMiddle === undefined ? {} : { ballMiddle: tuple(joint.ballMiddle) }),
        ...(joint.ballBreadth === undefined ? {} : { ballBreadth: joint.ballBreadth }),
      }),
    ),
  )) {
    if (HUMAN_CANONICAL_SOLIDS_DIGIT.test(module.bone)) continue;
    const carrier: AutoMovieHumanoidBone = joints.get(module.bone)!.carrier;
    const layers: IAutoMovieVector3[][] = [
      ...(module.basePole === undefined ? [] : [[reflect(module.basePole)]]),
      ...module.rings.map(
        (
          ring: IAutoMovieResolveHumanoidRingModules.IRing,
        ): IAutoMovieVector3[] => ring.points.map(reflect),
      ),
      ...(module.pole === null ? [] : [[reflect(module.pole)]]),
    ];
    const runs: IHumanCanonicalSolidsRun[] = [];
    let start: number = 0;
    while (start + 1 < layers.length) {
      let end: number = start + 1;

      // Keep the widest run whose points and edges meet its hull surface.
      let accepted: IHumanCanonicalSolidsRun | undefined;
      while (end + 1 < layers.length) {
        const run: IAutoMovieVector3[][] = layers.slice(start, end + 2);
        const points: IAutoMovieVector3[] = run.flat();
        const hull: IAutoMoviePhysicalHullFaces.IHull | undefined =
          surfaceHull(run, points);
        if (hull === undefined) break;
        accepted = { points, hull };
        end++;
      }
      runs.push(accepted ?? { points: layers.slice(start, end + 1).flat() });
      start = end;
    }
    runs.forEach((
      { points, hull }: IHumanCanonicalSolidsRun,
      index: number,
    ): void => {
      const built: IAutoMoviePhysicalHullFaces.IHull =
        hull ?? AutoMovieGeometryPhysicalHullFaces.build(points, false);
      const solid: ReturnType<typeof AutoMovieGeometryPhysics.hullFacesMass> =
        AutoMovieGeometryPhysics.hullFacesMass(built);
      solids.push({
        id: runs.length === 1 ? module.bone : `${module.bone}.${index}`,
        carrier,
        centre: solid.centerOfMass,
        // Store the points in the centroid frame of the computed solid.
        points: AutoMovieGeometryPhysicalHullFaces.shift(
          points,
          solid.centerOfMass,
        ),
        volume: solid.volume,
        inertia: solid.inertia,
        inertiaRotation: solid.inertiaRotation,
      });
    });
  }
  return solids;
}
