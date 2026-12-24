import {
  type IAutoMovieGeometryError,
  type IAutoMovieMesh,
  type IAutoMoviePhysicalHullFaces,
  type IAutoMovieResult,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { type AutoMovieGeometryConvexFracture } from "../../operations/AutoMovieGeometryConvexFracture";
import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { makeMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { buildConvexHull } from "../mesh-building/buildConvexHull";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { type ICorner } from "./ICorner";
import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";
import { add } from "./add";
import { clipCell } from "./clipCell";
import { exactPoint } from "./exactPoint";
import { pointKey } from "./pointKey";
import { polytopeVertices } from "./polytopeVertices";
import { scale } from "./scale";
import { side } from "./side";
import { supportPlane } from "./supportPlane";

/*
 * Voronoi clipping adapted to exact local coordinates from Bullet's
 * VoronoiFractureDemo, copyright (c) 2011 Alain Ducharme.
 *
 * Bullet Continuous Collision Detection and Physics Library
 * Copyright (c) 2003-2006 Erwin Coumans  https://bulletphysics.org
 *
 * This software is provided 'as-is', without any express or implied warranty.
 * In no event will the authors be held liable for any damages arising from the
 * use of this software.
 * Permission is granted to anyone to use this software for any purpose,
 * including commercial applications, and to alter it and redistribute it
 * freely, subject to the following restrictions:
 *
 * 1. The origin of this software must not be misrepresented; you must not
 *    claim that you wrote the original software. If you use this software in
 *    a product, an acknowledgment in the product documentation would be
 *    appreciated but is not required.
 * 2. Altered source versions must be plainly marked as such, and must not be
 *    misrepresented as being the original software.
 * 3. This notice may not be removed or altered from any source distribution.
 */

export function partitionConvexHull(
  corners: readonly IAutoMovieVector3[],
  sites: readonly IAutoMovieVector3[],
): IAutoMovieResult<AutoMovieGeometryConvexFracture.IShard[], IAutoMovieGeometryError, AutoMovieGeometryConvexFracture.IShard[] | null> {
  if (sites.length === 0)
    return refuseGeometry("mesh", "Convex fracture needs at least one site.", {
      path: "$input.sites",
      value: sites,
    });
  const hull: IAutoMoviePhysicalHullFaces.IHull =
    buildPhysicalHullFaces(corners);
  if (hull.faces.length === 0)
    return refuseGeometry("mesh", "Convex fracture needs a hull with positive volume.", {
      path: "$input.corners",
      value: corners,
    });
  const authored: Map<IAutoMovieVector3, IPoint> = new Map();
  for (const corner of corners) authored.set(corner, exactPoint(corner));
  const planes: IPlane[] = [];
  for (const face of hull.faces) {
    const plane = supportPlane(face, authored);
    if (!plane.success) return plane;
    planes.push(plane.value);
  }

  const seeds: IPoint[] = sites.map(exactPoint);
  const keys: Set<string> = new Set();
  for (const [site, seed] of seeds.entries()) {
    const key: string = pointKey(seed);
    if (keys.has(key))
      return refuseGeometry("mesh", "Convex fracture sites must be distinct.", {
        path: `$input.sites[${site}]`,
        value: sites[site],
      });
    if (planes.some((plane: IPlane): boolean => side(plane, seed) > 0))
      return refuseGeometry("mesh", "A convex fracture site lies outside the source hull.", {
        path: `$input.sites[${site}]`,
        value: sites[site],
      });
    keys.add(key);
  }

  const authoredVertices: IPoint[] = hull.vertices.map(
    (point: IAutoMovieVector3): IPoint => authored.get(point)!,
  );
  // The planes meet in the hull's own corners when every face is exactly
  // planar, and beside them by their rounding otherwise.
  const points: IPoint[] = hull.faces.every(
    (face: IAutoMoviePhysicalHullFaces.IFace, index: number): boolean =>
      face.loop.every(
        (point: IAutoMovieVector3): boolean =>
          side(planes[index]!, authored.get(point)!) === 0,
      ),
  )
    ? authoredVertices
    : polytopeVertices(
        planes,
        scale(
          authoredVertices.reduce(add),
          makeMotionKeyFraction(1n, BigInt(authoredVertices.length)),
        ),
      );
  const vertices: ICorner[] = points.map(
    (point: IPoint): ICorner => ({
      point,
      planes: planes.filter(
        (plane: IPlane): boolean => side(plane, point) === 0,
      ),
    }),
  );
  const shards: AutoMovieGeometryConvexFracture.IShard[] = [];
  const errors: IAutoMovieGeometryError[] = [];
  for (const [site, seed] of seeds.entries()) {
    const mesh: IAutoMovieMesh = buildConvexHull(
      clipCell(planes, vertices, seeds, site, seed),
    );
    const report = inspectMeshTopology(mesh);
    if (!report.watertight || report.degenerate !== 0 || report.volume <= 0) {
      errors.push(...refuseGeometry("mesh", "A convex fracture cell did not produce a closed shard.", {
        path: `$input.sites[${site}]`,
        value: sites[site],
      }).errors);
      continue;
    }
    shards.push({ site, mesh });
  }
  if (errors.length !== 0)
    return { success: false, value: shards.length === 0 ? null : shards, errors };
  return { success: true, value: shards };
}
