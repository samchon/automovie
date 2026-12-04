import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineRigidTransform } from "../../math/AutoMovieEngineRigidTransform";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import type { AutoMovieEnginePhysicsPairDistanceTypes } from "../AutoMovieEnginePhysicsPairDistanceTypes";
import { PhysicalShapePairDistanceImplementationData } from "./PhysicalShapePairDistanceImplementationData";
import { physicalShapeBoundsImplementation } from "./physicalShapeBoundsImplementation";
import { physicalShapeFrame } from "./physicalShapeFrame";
import { physicalShapeQueryImplementation } from "./physicalShapeQueryImplementation";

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
  best?: number,
) => number {
  const solidA: IAutoMoviePhysicalShape = bind(shapeA);
  const solidB: IAutoMoviePhysicalShape = bind(shapeB);
  const a: IShapeDistance = prepareShapeDistance(solidA);
  const b: IShapeDistance = prepareShapeDistance(solidB);
  return (poseA, poseB, best = Infinity) =>
    readShapePairDistance(a, b, poseA, poseB, best);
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
  const frame: IShapeDistance["frame"] =
    physicalShapeFrame.preparePhysicalShapeFrame(shape);
  let wires: IShapeDistance["wires"];
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    wires = {
      corners: Array.from(
        { length: 8 },
        (_: unknown, corner: number): IAutoMovieVector3 =>
          PhysicalShapePairDistanceImplementationData.boxCorner(half, corner),
      ),
      radius: 0,
    };
  } else wires = PhysicalShapePairDistanceImplementationData.frameOf(shape);
  return {
    frame,
    wires,
    bounds:
      physicalShapeBoundsImplementation.preparePhysicalShapeBoundsFromFrame(shape),
    distance: physicalShapeQueryImplementation.prepareDistanceFromFrame(shape),
  };
}

/*
 * Carry one minimum through the geometry, as FCL's dynamic AABB tree passes
 * min_dist through distanceRecurse (df2702ca5e703dec, BSD-3-Clause,
 * include/fcl/broadphase/broadphase_dynamic_AABB_tree-inl.h).
 * The signed wire bound below still applies after a pair penetrates.
 */
function readShapePairDistance(
  a: IShapeDistance,
  b: IShapeDistance,
  poseA: IAutoMovieRigidTransform,
  poseB: IAutoMovieRigidTransform,
  best: number,
): number {
  const frameA: physicalShapeFrame.IFrame = a.frame(poseA);
  const frameB: physicalShapeFrame.IFrame = b.frame(poseB);
  return readSide(
    b,
    a,
    frameB,
    frameA,
    readSide(a, b, frameA, frameB, best),
  );
}

/* Read one shape's wires against the other shape in their original order. */
function readSide(
  own: IShapeDistance,
  other: IShapeDistance,
  { centre, rotation }: physicalShapeFrame.IFrame,
  otherFrame: physicalShapeFrame.IFrame,
  found: number,
): number {
  const { wires }: IShapeDistance = own;
  const radius: number = wires.radius;
  let least: number = found;
  const world: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint({ position: centre, rotation });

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
  if ("corners" in wires) {
    const corners: IAutoMovieVector3[] = wires.corners.map(world);
    for (const [a, b] of PhysicalShapePairDistanceImplementationData.BOX_EDGES)
      read(corners[a]!, corners[b]!);
  } else {
    for (const [a, b] of wires.segments) {
      const from: IAutoMovieVector3 = world(a);
      read(from, a === b ? from : world(b));
    }
  }
  return least;

  function read(from: IAutoMovieVector3, to: IAutoMovieVector3): void {
    const bound: number = least + around + radius;
    if (bound <= 0) return;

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
      return;

    // The wire has one radius, so widening follows the bare segment minimum.
    least = Math.min(least, distance(from, to) - radius);
  }
}

const MINIMUM_NORMAL: number = 2 ** -1022;

interface IShapeDistance {
  frame: ReturnType<typeof physicalShapeFrame.preparePhysicalShapeFrame>;
  wires: AutoMovieEnginePhysicsPairDistanceTypes.IWires | IBoxWires;
  bounds: ReturnType<
    typeof physicalShapeBoundsImplementation.preparePhysicalShapeBoundsFromFrame
  >;
  distance: ReturnType<
    typeof physicalShapeQueryImplementation.prepareDistanceFromFrame
  >;
}

/* Box edges share their signed corners through a fixed topology. */
interface IBoxWires {
  corners: readonly IAutoMovieVector3[];
  radius: 0;
}

interface IPhysicalShapePairDistanceImplementation {
  preparePhysicalShapePairDistance: typeof preparePhysicalShapePairDistance;
  physicalShapePairDistanceWires: typeof PhysicalShapePairDistanceImplementationData.frameOf;
}
