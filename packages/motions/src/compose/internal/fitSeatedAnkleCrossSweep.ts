import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { fitSeatedAnkleCrossShape } from "./fitSeatedAnkleCrossShape";

/*
 * An axis from a real material witness certifies a pair only when the actual
 * projected solids are farther apart than the same swept displacement bound.
 * The exact pair distance remains authoritative whenever the plane falls
 * short.
 *
 * This uses the axial projection in Gottschalk, Lin and Manocha (1996), section
 * 5, https://www.cs.cornell.edu/trajectories/cs667/2005sp/readings/gottschalk96.pdf,
 * alongside a displacement bound as in Tang, Kim and Manocha (2009),
 * https://gamma-web.iacs.umd.edu/papers/documents/articles/2009/tang09.pdf.
 */
export function fitSeatedAnkleCrossSweep(
  carrying: readonly fitSeatedAnkleCrossShape.IShape[],
  movingShapes: readonly IAutoMoviePhysicalShape[],
  contactNormal: IAutoMovieVector3,
  distances: ReturnType<typeof fitSeatedAnkleCrossShape.prepareDistances>,
): (
  index: number,
  moving: fitSeatedAnkleCrossShape.IShape,
  sweep: number,
) => number {
  // Each carrying collider's bounds and nearest-point readers, prepared once.
  const bounds = carrying.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape.shape),
  );
  const nearest = carrying.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape.shape),
  );
  const lowest = movingShapes.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowestFromParent(shape),
  );
  const contact = carrying.map((shape, index) =>
    sweepPlane(contactNormal, shape, bounds[index]!),
  );
  return (index, moving, sweep) => {
    // The fixed shape is the carrying leg's at its place in the list.
    const fixed = carrying[index]!;
    const readLowest = lowest[moving.slot]!;
    const retained = projectedGap(contact[index], moving, readLowest);
    if (retained > sweep) return retained;

    const center = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(moving.bounds.min, moving.bounds.max),
      0.5,
    );
    const witness = nearest[index]!(fixed.pose, center, center);
    const candidate = sweepPlane(witness.normal, fixed, bounds[index]!);
    const separation = projectedGap(candidate, moving, readLowest);
    if (candidate !== undefined && separation > sweep) return separation;
    return distances[fixed.slot]![moving.slot]!(fixed.pose, moving.pose);
  };
}

const RAD = Math.PI / 180;

interface ISweepPlane {
  rotation: fitSeatedAnkleCrossShape.IShape["pose"]["rotation"];
  fixedMaximum: number;
  fixedScale: number;
}

function sweepPlane(
  direction: IAutoMovieVector3,
  fixed: fitSeatedAnkleCrossShape.IShape,
  boundsOf: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>,
): ISweepPlane | undefined {
  const normal = AutoMovieEngineVector3.normalize(direction);
  if (AutoMovieEngineVector3.length(normal) <= 0) return undefined;
  const axis = AutoMovieEngineVector3.cross(normal, { x: 0, y: 1, z: 0 });
  const sine = AutoMovieEngineVector3.length(axis);
  const rotation =
    sine > Number.EPSILON
      ? AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
          Math.atan2(sine, normal.y) / RAD,
        )
      : AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
          normal.y >= 0 ? 0 : 180,
        );
  const fixedMaximum = boundsOf({
    position: {
      x: 0,
      y: AutoMovieEngineQuaternion.rotateVectorY(rotation, fixed.pose.position),
      z: 0,
    },
    rotation: AutoMovieEngineQuaternion.multiply(rotation, fixed.pose.rotation),
  }).max.y;
  return { rotation, fixedMaximum, fixedScale: projectionScale(fixed) };
}

function projectedGap(
  plane: ISweepPlane | undefined,
  moving: fitSeatedAnkleCrossShape.IShape,
  lowest: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBoundsLowestFromParent>,
): number {
  if (plane === undefined) return -Infinity;
  const movingMinimum = lowest(
    AutoMovieEngineQuaternion.rotateVectorY(
      plane.rotation,
      moving.pose.position,
    ),
    AutoMovieEngineQuaternion.multiply(plane.rotation, moving.pose.rotation),
  );
  // Both extrema use the same rotated axis. Bound roundoff against the terms
  // before cancellation, using a 64-operation binary64 error bound for the
  // quaternion compositions, projections, normalization and subtraction.
  // Borderline projections go to the original exact pair query.
  const operations = 64 * Number.EPSILON;
  const roundoff =
    (operations / (1 - operations)) *
    (plane.fixedScale + projectionScale(moving));
  return movingMinimum - plane.fixedMaximum - roundoff;
}

function projectionScale(row: fitSeatedAnkleCrossShape.IShape): number {
  const { position } = row.pose;
  const origin = row.shape.transform.position;
  const { min, max } = row.bounds;
  return (
    1 +
    Math.abs(position.x) +
    Math.abs(position.y) +
    Math.abs(position.z) +
    Math.abs(origin.x) +
    Math.abs(origin.y) +
    Math.abs(origin.z) +
    Math.max(Math.abs(min.x - position.x), Math.abs(max.x - position.x)) +
    Math.max(Math.abs(min.y - position.y), Math.abs(max.y - position.y)) +
    Math.max(Math.abs(min.z - position.z), Math.abs(max.z - position.z))
  );
}
