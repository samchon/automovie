import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { pointSegmentDistanceSquared } from "../../math/internal/pointSegmentDistance";
import type { AutoMovieEnginePhysicsPairDistanceTypes } from "../AutoMovieEnginePhysicsPairDistanceTypes";
import "../internal/physicalHullEdges";
import { PhysicalShapePairDistanceImplementationData } from "./PhysicalShapePairDistanceImplementationData";
import { physicalShapeBoundsImplementation } from "./physicalShapeBoundsImplementation";
import { physicalShapeHull } from "./physicalShapeHull";
import { physicalShapeQueryImplementation } from "./physicalShapeQueryImplementation";

/*
 * Internal implementations shared by the one-function entry modules.
 */
/*
 * Internal typed runtime implementations shared by the query entry modules.
 */
export const physicalShapePairDistanceImplementation: IPhysicalShapePairDistanceImplementation =
  {
    physicalShapePairDistance,
    physicalShapePairDistanceWires,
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
 * Parameter poseA: The first shape's parent pose, world metres.
 * Parameter shapeA: The first shape.
 * Parameter poseB: The second shape's parent pose, world metres.
 * Parameter shapeB: The second shape.
 * Returns: Metres, negative when the shapes overlap.
 */
function physicalShapePairDistance(
  poseA: IAutoMovieRigidTransform,
  shapeA: IAutoMoviePhysicalShape,
  poseB: IAutoMovieRigidTransform,
  shapeB: IAutoMoviePhysicalShape,
): number {
  let hulls:
    | Map<IAutoMoviePhysicalShapeHull, IAutoMoviePhysicalShapeHull>
    | undefined;
  function bound(shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape {
    // As in GodotConvexPolygonShape3D::_setup, one built hull supplies
    // the fixed support data. Both wire passes share it for this pair.
    if (shape.kind !== "hull" || shape.hull !== undefined) return shape;
    hulls ??= new Map();
    const previous: IAutoMoviePhysicalShapeHull | undefined = hulls.get(shape);
    if (previous !== undefined) return previous;
    const prepared: IAutoMoviePhysicalShapeHull = {
      kind: "hull",
      id: shape.id,
      material: shape.material,
      transform: shape.transform,
      points: shape.points,
    };
    prepared.hull = physicalShapeHull(prepared);
    hulls.set(shape, prepared);
    return prepared;
  }

  let least: number = Infinity;
  for (const [pose, shape, otherPose, other] of [
    [poseA, shapeA, poseB, shapeB],
    [poseB, shapeB, poseA, shapeA],
  ] as const) {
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
    // Adjacent hull wires borrow the same local corner. Each fixed placement
    // transforms that corner once, including when a later wire is culled.
    const placed: Map<IAutoMovieVector3, IAutoMovieVector3> | undefined =
      shape.kind === "hull" ? new Map() : undefined;
    function world(p: IAutoMovieVector3): IAutoMovieVector3 {
      const known: IAutoMovieVector3 | undefined = placed?.get(p);
      if (known !== undefined) return known;
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineQuaternion.rotateVector(rotation, p),
      );
      placed?.set(p, point);
      return point;
    }
    const frame: AutoMovieEnginePhysicsPairDistanceTypes.IWires =
      physicalShapePairDistanceWires(bound(shape));

    // The other shape lies inside the sphere about its bounds, so a wire is
    // no nearer it than the wire is to that sphere, inside the shape or out:
    // a wire that far cannot lower the least found so far and is not queried.
    const bounds: ReturnType<
      typeof physicalShapeBoundsImplementation.physicalShapeBounds
    > = physicalShapeBoundsImplementation.physicalShapeBounds(otherPose, other);
    const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(bounds.min, bounds.max),
      0.5,
    );
    const around: number = AutoMovieEngineVector3.distance(middle, bounds.max);
    let distance:
      | ReturnType<typeof physicalShapeQueryImplementation.prepare>
      | undefined;
    for (const [a, b] of frame.segments) {
      const from: IAutoMovieVector3 = world(a);
      const to: IAutoMovieVector3 = a === b ? from : world(b);
      const bound: number = least + around + frame.radius;
      if (
        bound <= 0 ||
        pointSegmentDistanceSquared(middle, from, to) >= bound * bound
      )
        continue;
      distance ??= physicalShapeQueryImplementation.prepare(
        otherPose,
        bound(other),
      );
      least = Math.min(least, distance(from, to) - frame.radius);
    }
  }
  return least;
}

/*
 * The wire frame of one shape: a sphere's centre and a capsule's axis widened
 * by their radius, a box's and a hull's edges widened by nothing. A hull's
 * edges are kept per point list.
 * Parameter shape: The shape.
 * Returns: Its wire frame, shape-local metres.
 */
function physicalShapePairDistanceWires(
  shape: IAutoMoviePhysicalShape,
): AutoMovieEnginePhysicsPairDistanceTypes.IWires {
  return PhysicalShapePairDistanceImplementationData.frameOf(shape);
}

interface IPhysicalShapePairDistanceImplementation {
  physicalShapePairDistance: typeof physicalShapePairDistance;
  physicalShapePairDistanceWires: typeof physicalShapePairDistanceWires;
}
