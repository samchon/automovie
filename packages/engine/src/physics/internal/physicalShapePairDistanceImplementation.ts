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
import { physicalShapeFrame } from "./physicalShapeFrame";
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

/** Bind both shapes' wires and solid readers before placement. */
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
    frame: physicalShapeFrame.preparePhysicalShapeFrame(shape),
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
    if (bound <= 0) continue;

    // Keep the segment projection's admission in world coordinates. An
    // overflowing or subnormal squared bound cannot certify pruning, so read
    // the wire against the solid in those cases.
    const squaredDistance: number =
      AutoMovieEngineMath.preparePointSegmentDistanceSquared(from, to)(middle);
    const squaredBound: number = bound * bound;
    if (
      squaredDistance >= squaredBound &&
      squaredBound >= MINIMUM_NORMAL &&
      squaredBound <= Number.MAX_VALUE
    )
      continue;

    // The wire has one radius, so widening follows the bare segment minimum.
    least = Math.min(least, distance(from, to) - radius);
  }
  return least;
}

const MINIMUM_NORMAL: number = 2 ** -1022;

interface IShapeDistance {
  frame: ReturnType<typeof physicalShapeFrame.preparePhysicalShapeFrame>;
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
