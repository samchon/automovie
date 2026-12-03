import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareHumanCollidersPlaced } from "../../posture/internal/prepareHumanCollidersPlaced";

/*
 * The seated ankle cross's placed shapes: the legs' colliders as placed, their
 * pair distance and the gap of their bounds.
 */
export namespace fitSeatedAnkleCrossShape {
  /*
   * A leg's collider as placed: its bone, world pose, shape and world bounds.
   */
  export interface IShape {
    /*
     * The bone the collider rides.
     */
    bone: AutoMovieHumanoidBone;

    /*
     * The collider's world pose.
     */
    pose: IAutoMovieRigidTransform;

    /*
     * The collider.
     */
    shape: IAutoMoviePhysicalShape;

    /*
     * Its world axis-aligned bounds, metres.
     */
    bounds: IAutoMoviePhysicalShapeBounds.IResult;

    /*
     * Its place among the shapes of its reader (`IReader.shapes`).
     */
    slot: number;
  }

  /*
   * A reader of a set of bones' placed colliders, with the colliders it reads.
   */
  export interface IReader {
    /*
     * The placed colliders, each with its world bounds, from posed bone frames.
     */
    read: (frames: IAutoMovieResolvedBones) => IShape[];

    /*
     * Every collider the reader can read, by `IShape.slot`.
     */
    shapes: readonly IAutoMoviePhysicalShape[];
  }

  /*
   * Prepare the reader of a set of bones' placed colliders, each with its world
   * bounds.
   * Parameter body: The performer's body.
   * Parameter bones: The bones whose colliders are read.
   * Returns: The reader from posed bone frames, and its colliders.
   */
  export function readShapes(
    body: IAutoMovieMotionHumanBody,
    bones: readonly AutoMovieHumanoidBone[],
  ): IReader {
    const shapes: IAutoMoviePhysicalShape[] = [];
    const place: ReturnType<typeof prepareHumanCollidersPlaced<ISlot[]>> =
      prepareHumanCollidersPlaced(
        body,
        bones,
        (segment): ISlot[] =>
          segment.shapes.map(
            (shape: IAutoMoviePhysicalShape): ISlot => ({
              slot: shapes.push(shape) - 1,
              bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape),
            }),
          ),
      );
    return {
      read: (frames: IAutoMovieResolvedBones): IShape[] =>
        place(frames).flatMap(({ bone, pose, shapes: placed, prepared }) =>
          placed.map(
            (shape: IAutoMoviePhysicalShape, i: number): IShape => ({
              bone,
              pose,
              shape,
              bounds: prepared[i]!.bounds(pose),
              slot: prepared[i]!.slot,
            }),
          ),
        ),
      shapes,
    };
  }

  /*
   * Prepare the least distance between a carrying collider and a moving one,
   * metres (the engine's pair query), for every pair of the two readers.
   * Parameter fixed: The carrying leg's colliders (`IReader.shapes`).
   * Parameter moving: The moving leg's colliders (`IReader.shapes`).
   * Returns: By the carrying and the moving collider's `slot`, the distance
   * from their world poses; negative when they overlap.
   */
  export function prepareDistances(
    fixed: readonly IAutoMoviePhysicalShape[],
    moving: readonly IAutoMoviePhysicalShape[],
  ): ((
    fixed: IAutoMovieRigidTransform,
    moving: IAutoMovieRigidTransform,
  ) => number)[][] {
    return fixed.map((a: IAutoMoviePhysicalShape) =>
      moving.map((b: IAutoMoviePhysicalShape) =>
        AutoMovieEnginePhysics.preparePhysicalShapePairDistance(a, b),
      ),
    );
  }

  /*
   * The gap between two axis-aligned bounds, metres: zero where they overlap.
   * Parameter a: The first bounds.
   * Parameter b: The second bounds.
   * Returns: Metres.
   */
  export function boundsGap(
    a: IAutoMoviePhysicalShapeBounds.IResult,
    b: IAutoMoviePhysicalShapeBounds.IResult,
  ): number {
    return Math.hypot(
      Math.max(a.min.x - b.max.x, b.min.x - a.max.x, 0),
      Math.max(a.min.y - b.max.y, b.min.y - a.max.y, 0),
      Math.max(a.min.z - b.max.z, b.min.z - a.max.z, 0),
    );
  }
}

/*
 * What a segment prepares for each of its shapes: its slot and its bounds.
 */
interface ISlot {
  slot: number;
  bounds: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeBounds>;
}
