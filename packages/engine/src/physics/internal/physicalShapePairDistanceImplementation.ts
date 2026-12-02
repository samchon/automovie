import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicsPairDistanceTypes } from "../AutoMovieEnginePhysicsPairDistanceTypes";
import { PhysicalShapePairDistanceImplementationData } from "./PhysicalShapePairDistanceImplementationData";
import { physicalShapeBoundsImplementation } from "./physicalShapeBoundsImplementation";
import {
  preparePhysicalShapeFrame,
  type physicalShapeFrame,
} from "./physicalShapeFrame";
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
  const a: IShapeDistance = prepareShapeDistance(solidA);
  const b: IShapeDistance = prepareShapeDistance(solidB);
  return (poseA, poseB) => readShapePairDistance(a, b, poseA, poseB);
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
 * A shape's fixed geometry, shared whether it supplies the wires or the solid.
 */
function prepareShapeDistance(shape: IAutoMoviePhysicalShape): IShapeDistance {
  return {
    frame: preparePhysicalShapeFrame(shape),
    wires: PhysicalShapePairDistanceImplementationData.frameOf(shape),
    bounds:
      physicalShapeBoundsImplementation.preparePhysicalShapeBoundsFromFrame(shape),
    distance: physicalShapeQueryImplementation.prepareDistanceFromFrame(shape),
  };
}

/** Read signed distance using geometry prepared for each shape. */
function readShapePairDistance(
  a: IShapeDistance,
  b: IShapeDistance,
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
): number {
  const frameA: physicalShapeFrame.IFrame = a.frame(poseA);
  const frameB: physicalShapeFrame.IFrame = b.frame(poseB);
  return readSide(b, a, frameB, frameA, readSide(a, b, frameA, frameB, Infinity));
}

/* Read one shape's wires against the other shape in their original order. */
function readSide(
  own: IShapeDistance,
  other: IShapeDistance,
  { centre, rotation }: physicalShapeFrame.IFrame,
  otherFrame: physicalShapeFrame.IFrame,
  found: number,
): number {
  const { segments, radius } = own.wires;
  let least: number = found;
  function world(p: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      centre,
      AutoMovieEngineQuaternion.rotateVector(rotation, p),
    );
  }

  // The other shape lies inside the sphere about its bounds, so a wire is
  // no nearer it than the wire is to that sphere, inside the shape or out.
  const bounds: IAutoMoviePhysicalShapeBounds.IResult = other.bounds(
    otherFrame.centre,
    otherFrame.rotation,
  );
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(bounds.min, bounds.max),
    0.5,
  );
  const around: number = AutoMovieEngineVector3.distance(middle, bounds.max);
  const distance: AutoMovieEnginePhysics.ISegmentDistance =
    other.distance(otherFrame);
  for (const [a, b] of segments) {
    const from: IAutoMovieVector3 = world(a);
    const to: IAutoMovieVector3 = a === b ? from : world(b);
    const bound: number = least + around + radius;
    if (
      bound <= 0 ||
      AutoMovieEngineMath.preparePointSegmentDistanceSquared(from, to)(middle) >=
        bound * bound
    )
      continue;

    least = Math.min(least, distance(from, to) - radius);
  }
  return least;
}

interface IShapeDistance {
  frame: ReturnType<typeof preparePhysicalShapeFrame>;
  wires: AutoMovieEnginePhysicsPairDistanceTypes.IWires;
  bounds: ReturnType<
    typeof physicalShapeBoundsImplementation.preparePhysicalShapeBoundsFromFrame
  >;
  distance: ReturnType<
    typeof physicalShapeQueryImplementation.prepareDistanceFromFrame
  >;
}

interface IPhysicalShapePairDistanceImplementation {
  preparePhysicalShapePairDistance: typeof preparePhysicalShapePairDistance;
  physicalShapePairDistanceWires: typeof PhysicalShapePairDistanceImplementationData.frameOf;
}
