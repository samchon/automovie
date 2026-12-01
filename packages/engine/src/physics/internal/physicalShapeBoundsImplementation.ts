import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Internal entry points for the composed physical-shape bounds queries.
 */
export const physicalShapeBoundsImplementation: IPhysicalShapeBoundsImplementation =
  {
    preparePhysicalShapeBounds,
    preparePhysicalShapeBoundsLowest,
    preparePhysicalShapeBoundsLowestFromParent,
    preparePhysicalShapeBoundsFromFrame,
  };

/*
 * Exact world axis bounds of the admitted sphere, Y capsule, oriented box or
 * convex hull; a hull's bounds are those of its rotated points.
 * Parameter shape: Admitted local shape geometry and transform, in metres.
 * Returns: Fresh world-axis minimum and maximum coordinates at a parent pose
 * in world metres with an admitted unit rotation.
 * For an unknown runtime shape kind; admission of numeric
 * geometry remains the caller's responsibility.
 */
function preparePhysicalShapeBounds(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult {
  const own: IAutoMovieRigidTransform = shape.transform;
  const fromFrame: ReturnType<typeof preparePhysicalShapeBoundsFromFrame> =
    preparePhysicalShapeBoundsFromFrame(shape);
  return (pose) => {
    // Read the parent position before rotation, as the original add operands do.
    const origin: IAutoMovieVector3 = pose.position;
    const center: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      pose.rotation,
      own.position,
    );
    center.x = origin.x + center.x;
    center.y = origin.y + center.y;
    center.z = origin.z + center.z;
    return fromFrame(
      center,
      AutoMovieEngineQuaternion.multiply(pose.rotation, own.rotation),
    );
  };
}

/*
 * The exact world-axis minimum Y, metres, for a floor-only observation.
 * Compose the needed components of the same admitted parent/local frame,
 * keeping its original Y expression, vertex order and Math.min/NaN behavior.
 * Every shape remains queried; only unused axes/maxima and result records are
 * omitted. Sphere/capsule/box are constant work and hulls scan V points.
 * KnockdownFloor consumes this scalar in both floor reductions. Each call
 * reads current geometry and releases its frame/vertex temporaries on
 * return.
 */
function preparePhysicalShapeBoundsLowest(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => number {
  const lowest: ReturnType<typeof preparePhysicalShapeBoundsLowestFromParent> =
    preparePhysicalShapeBoundsLowestFromParent(shape);
  return (pose) => lowest(pose.position.y, pose.rotation);
}

/*
 * Exact minimum Y from an actual parent's world Y and unit rotation. The
 * shape's local transform is still applied here. This shares lowest's
 * numerical owner without asking a floor-only caller to construct unused
 * parent X/Z coordinates or a transform wrapper. Inputs are admitted by the
 * caller; every actual shape and hull vertex remains observed.
 */
function preparePhysicalShapeBoundsLowestFromParent(
  shape: IAutoMoviePhysicalShape,
): (
  parentY: number,
  parentRotation: IAutoMovieRigidTransform["rotation"],
) => number {
  const own: IAutoMovieRigidTransform = shape.transform;
  if (shape.kind === "sphere") {
    const { radius } = shape;
    return (parentY, parentRotation) =>
      parentY +
      AutoMovieEngineQuaternion.rotateVectorY(parentRotation, own.position) -
      radius;
  }
  const lowest: ReturnType<typeof prepareLowestFromShapeFrame> =
    prepareLowestFromShapeFrame(shape);
  return (parentY, parentRotation) =>
    lowest(
      parentY +
        AutoMovieEngineQuaternion.rotateVectorY(parentRotation, own.position),
      AutoMovieEngineQuaternion.multiply(parentRotation, own.rotation),
    );
}

/*
 * Read bounds from an actual composed shape centre and orientation. The
 * centre is in world metres and rotation includes both parent and local shape
 * rotation; shape.transform has already been applied and is not applied
 * again. All shape geometry is admitted by the caller.
 *
 * This is the same numerical owner as physicalShapeBounds: sphere, capsule
 * and box extents retain their original expressions and hull extrema retain
 * original vertex order. It mutates and retains no input.
 * Parameter takeHullPoint: Optional synchronous ownership transfer of each fresh
 * rotated hull offset in world axes, before translation and after extrema
 * consumption. It may adopt or mutate that vector but must not change the
 * shape or current frame.
 */
function preparePhysicalShapeBoundsFromFrame(
  shape: IAutoMoviePhysicalShape,
): (
  center: IAutoMovieVector3,
  rotation: IAutoMovieRigidTransform["rotation"],
  takeHullPoint?: (point: IAutoMovieVector3) => void,
) => IPhysicalShapeBoundsFromFrameResult {
  if (shape.kind === "sphere") return prepareSphereBounds(shape.radius);
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (center, rotation) => {
      const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        AXIS_Y,
      );
      return about(center, {
        x: Math.abs(axis.x) * halfLength + radius,
        y: Math.abs(axis.y) * halfLength + radius,
        z: Math.abs(axis.z) * halfLength + radius,
      });
    };
  }
  if (shape.kind === "hull") {
    const { points } = shape;
    return (center, rotation, takeHullPoint) => {
      // A hull's bounds are its vertices' bounds about the shape centre.
      let minX: number = Infinity;
      let minY: number = Infinity;
      let minZ: number = Infinity;
      let maxX: number = -Infinity;
      let maxY: number = -Infinity;
      let maxZ: number = -Infinity;
      for (const point of points) {
        const world: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          rotation,
          point,
        );
        minX = Math.min(minX, world.x);
        minY = Math.min(minY, world.y);
        minZ = Math.min(minZ, world.z);
        maxX = Math.max(maxX, world.x);
        maxY = Math.max(maxY, world.y);
        maxZ = Math.max(maxZ, world.z);
        takeHullPoint?.(world);
      }
      return {
        min: { x: center.x + minX, y: center.y + minY, z: center.z + minZ },
        max: { x: center.x + maxX, y: center.y + maxY, z: center.z + maxZ },
      };
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    return (center, rotation) => {
      const x: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        AXIS_X,
      );
      const y: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        AXIS_Y,
      );
      const z: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        AXIS_Z,
      );
      return about(center, {
        x:
          Math.abs(x.x) * half.x +
          Math.abs(y.x) * half.y +
          Math.abs(z.x) * half.z,
        y:
          Math.abs(x.y) * half.x +
          Math.abs(y.y) * half.y +
          Math.abs(z.y) * half.z,
        z:
          Math.abs(x.z) * half.x +
          Math.abs(y.z) * half.y +
          Math.abs(z.z) * half.z,
      });
    };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

/*
 * The bounds of an extent either side of a centre.
 */
function about(
  center: IAutoMovieVector3,
  extent: IAutoMovieVector3,
): IPhysicalShapeBoundsFromFrameResult {
  return {
    min: AutoMovieEngineVector3.subtract(center, extent),
    max: AutoMovieEngineVector3.add(center, extent),
  };
}

/*
 * A sphere's six original centre-plus/minus-radius expressions need no
 * orientation.
 */
function prepareSphereBounds(
  radius: number,
): (center: IAutoMovieVector3) => ISphereBoundsResult {
  return (center) => ({
    min: { x: center.x - radius, y: center.y - radius, z: center.z - radius },
    max: { x: center.x + radius, y: center.y + radius, z: center.z + radius },
  });
}

/*
 * Fixed unit directions are read without mutation by quaternion rotation.
 */
const AXIS_X: Readonly<IAutoMovieVector3> = { x: 1, y: 0, z: 0 };

/*
 * Capsule's length axis and the second oriented-box column.
 */
const AXIS_Y: Readonly<IAutoMovieVector3> = { x: 0, y: 1, z: 0 };

/*
 * Third oriented-box column, shared without caller-owned geometry.
 */
const AXIS_Z: Readonly<IAutoMovieVector3> = { x: 0, y: 0, z: 1 };

/*
 * One original minimum-Y kernel consumes already composed non-spherical shape
 * frames.
 */
function prepareLowestFromShapeFrame(
  shape: Exclude<IAutoMoviePhysicalShape, { kind: "sphere" }>,
): (
  centerY: number,
  rotation: IAutoMovieRigidTransform["rotation"],
) => number {
  if (shape.kind === "capsule") {
    const { halfLength, radius } = shape;
    return (centerY, rotation) => {
      const axis: number = AutoMovieEngineQuaternion.rotateVectorY(
        rotation,
        AXIS_Y,
      );
      return centerY - (Math.abs(axis) * halfLength + radius);
    };
  }
  if (shape.kind === "box") {
    const half: IAutoMovieVector3 = shape.halfExtents;
    return (centerY, rotation) => {
      const x: number = AutoMovieEngineQuaternion.rotateVectorY(
        rotation,
        AXIS_X,
      );
      const y: number = AutoMovieEngineQuaternion.rotateVectorY(
        rotation,
        AXIS_Y,
      );
      const z: number = AutoMovieEngineQuaternion.rotateVectorY(
        rotation,
        AXIS_Z,
      );
      const extent: number =
        Math.abs(x) * half.x + Math.abs(y) * half.y + Math.abs(z) * half.z;
      return centerY - extent;
    };
  }
  if (shape.kind === "hull") {
    const { points } = shape;
    return (centerY, rotation) => {
      let minimum: number = Infinity;
      for (const point of points)
        minimum = Math.min(
          minimum,
          AutoMovieEngineQuaternion.rotateVectorY(rotation, point),
        );
      return centerY + minimum;
    };
  }
  shape satisfies never;
  throw new Error("Unknown physical shape kind");
}

interface IPhysicalShapeBoundsImplementation {
  preparePhysicalShapeBounds: typeof preparePhysicalShapeBounds;
  preparePhysicalShapeBoundsLowest: typeof preparePhysicalShapeBoundsLowest;
  preparePhysicalShapeBoundsLowestFromParent: typeof preparePhysicalShapeBoundsLowestFromParent;
  preparePhysicalShapeBoundsFromFrame: typeof preparePhysicalShapeBoundsFromFrame;
}

interface IPhysicalShapeBoundsFromFrameResult {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

interface ISphereBoundsResult {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}
