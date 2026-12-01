import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicsPairDistanceTypes } from "../AutoMovieEnginePhysicsPairDistanceTypes";
import "../internal/physicalHullEdges";
import { PhysicalShapePairDistanceImplementationData } from "./PhysicalShapePairDistanceImplementationData";
import { physicalShapeBoundsImplementation } from "./physicalShapeBoundsImplementation";
import { physicalShapeQueryImplementation } from "./physicalShapeQueryImplementation";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Internal typed runtime implementations shared by the query entry modules.
 */
export const physicalShapePairDistanceImplementation: IPhysicalShapePairDistanceImplementation =
  {
    preparePhysicalShapePairDistance,
    physicalShapePairDistanceWires:
      PhysicalShapePairDistanceImplementationData.frameOf,
  };

/*
 * The signed distance between two admitted shapes, each placed by its parent
 * pose: positive when they are apart, negative when one enters the other.
 *
 * Every shape is a wire frame widened by a radius: a sphere is its centre and a
 * capsule its axis, widened by their radius; a box and a hull are their edges,
 * widened by nothing. The distance is the least, over both shapes, of the
 * signed distance from one shape's wires to the other shape
 * less the wires' radius.
 *
 * Apart, this is the exact distance between the two solids: the nearest pair of
 * points of two convex solids lies on a vertex or an edge of one of them, or on
 * the axis of a round one. Overlapping, it is how deep a wire of one lies
 * inside the other, the same depth a capsule's axis reads against a body, so
 * two capsules read their axis distance less both radii.
 * Parameter shapeA: The first shape.
 * Parameter shapeB: The second shape.
 * Returns: Metres, negative when the shapes overlap, at the shapes' parent
 * poses, world metres.
 */
function preparePhysicalShapePairDistance(
  shapeA: IAutoMoviePhysicalShape,
  shapeB: IAutoMoviePhysicalShape,
): (
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
) => number {
  const solidA: IAutoMoviePhysicalShape = bind(shapeA);
  const solidB: IAutoMoviePhysicalShape = bind(shapeB);
  const ofA: ReturnType<typeof prepareSide> = prepareSide(solidA, solidB);
  const ofB: ReturnType<typeof prepareSide> = prepareSide(solidB, solidA);
  return (poseA, poseB) => ofB(poseB, poseA, ofA(poseA, poseB, Infinity));
}

/*
 * As in GodotConvexPolygonShape3D::_setup, one built hull supplies the fixed
 * support data. Both wire passes share it for this pair.
 */
function bind(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
  if (shape.kind !== "hull" || shape.hull !== undefined) return shape;
  const prepared: IAutoMoviePhysicalShapeHull = {
    kind: "hull",
    id: shape.id,
    material: shape.material,
    transform: shape.transform,
    points: shape.points,
  };
  prepared.hull = AutoMovieEnginePhysics.physicalShapeHull(prepared);
  return prepared;
}

/*
 * The least of a distance found so far and one shape's wires' distance to the
 * other shape, less the wires' radius.
 */
function prepareSide(
  shape: IAutoMoviePhysicalShape,
  other: IAutoMoviePhysicalShape,
): (
  pose: IAutoMovieRigidTransform,
  otherPose: IAutoMovieRigidTransform,
  least: number,
) => number {
  const frame: AutoMovieEnginePhysicsPairDistanceTypes.IWires =
    PhysicalShapePairDistanceImplementationData.frameOf(shape);
  const boundsAt: ReturnType<
    typeof physicalShapeBoundsImplementation.preparePhysicalShapeBounds
  > = physicalShapeBoundsImplementation.preparePhysicalShapeBounds(other);
  const distanceAt: ReturnType<
    typeof physicalShapeQueryImplementation.prepareDistance
  > = physicalShapeQueryImplementation.prepareDistance(other);
  return (pose, otherPose, found) => {
    let least: number = found;
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        shape.transform.position,
      ),
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      pose.rotation,
      shape.transform.rotation,
    );
    function world(p: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineQuaternion.rotateVector(rotation, p),
      );
    }

    // The other shape lies inside the sphere about its bounds, so a wire is
    // no nearer it than the wire is to that sphere, inside the shape or out:
    // a wire that far cannot lower the least found so far and is not queried.
    const bounds: IAutoMoviePhysicalShapeBounds.IResult = boundsAt(otherPose);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(bounds.min, bounds.max),
      0.5,
    );
    const around: number = AutoMovieEngineVector3.distance(middle, bounds.max);
    const distance: AutoMovieEnginePhysics.ISegmentDistance =
      distanceAt(otherPose);
    for (const [a, b] of frame.segments) {
      const from: IAutoMovieVector3 = world(a);
      const to: IAutoMovieVector3 = a === b ? from : world(b);
      const bound: number = least + around + frame.radius;
      if (
        bound <= 0 ||
        AutoMovieEngineMath.pointSegmentDistanceSquared(middle, from, to) >=
          bound * bound
      )
        continue;

      least = Math.min(least, distance(from, to) - frame.radius);
    }
    return least;
  };
}

interface IPhysicalShapePairDistanceImplementation {
  preparePhysicalShapePairDistance: typeof preparePhysicalShapePairDistance;
  physicalShapePairDistanceWires: typeof PhysicalShapePairDistanceImplementationData.frameOf;
}
