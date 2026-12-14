import {
  AutoMovieArchetypeFrame,
  type AutoMovieArchetypeRide,
} from "../../../index";
import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Displayed-geometry readers for equine expression tests: a bar part's world axis, a muzzle's surface distance to a point and a plate's direction.
 */
export namespace equineExpressionObservation {
  /**
   * A bar's displayed world axis and radius.
   */
  export interface IBar {
    /** The bar's start, its local -Y end. */
    from: IAutoMovieVector3;

    /** The bar's end, its local +Y end. */
    to: IAutoMovieVector3;

    /** Its radius, metres. */
    radius: number;
  }

  /**
   * A part's displayed world frame.
   */
  export function frame(
    sample: AutoMovieArchetypeRide.IPose<string, string>,
    id: string,
  ): IAutoMovieTransform {
    const part: IAutoMovieModelPart | undefined = sample.archetype.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
    );
    if (part?.transform === undefined || part.transform === null)
      throw new Error(`No displayed part ${id}`);
    return AutoMovieArchetypeFrame.compose(sample.placement, part.transform);
  }

  /**
   * A bar part's displayed world axis.
   */
  export function bar(
    sample: AutoMovieArchetypeRide.IPose<string, string>,
    id: string,
  ): IBar {
    const part: IAutoMovieModelPart = sample.archetype.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
    )!;
    const geometry: IAutoMovieModelPart["geometry"] = part.geometry;
    if (
      geometry.type !== "primitive" ||
      (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
    )
      throw new Error(`${id} is not a bar`);
    const world: IAutoMovieTransform = frame(sample, id);
    const half: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      world.rotation,
      {
        x: 0,
        y: geometry.shape.height / 2,
        z: 0,
      },
    );
    return {
      from: AutoMovieCoreVector3.subtract(world.translation, half),
      to: AutoMovieCoreVector3.add(world.translation, half),
      radius: geometry.shape.radius,
    };
  }

  /**
   * The signed distance from a point to a bar's surface, metres.
   */
  export function surface(bar: IBar, point: IAutoMovieVector3): number {
    return (
      AutoMovieCoreMath.closestPointsBetweenSegments(point, point, bar.from, bar.to).distance -
      bar.radius
    );
  }

  /**
   * A part's displayed world +Y direction.
   */
  export function axis(
    sample: AutoMovieArchetypeRide.IPose<string, string>,
    id: string,
  ): IAutoMovieVector3 {
    return AutoMovieCoreQuaternion.rotateVector(frame(sample, id).rotation, {
      x: 0,
      y: 1,
      z: 0,
    });
  }

  /**
   * The angle between two directions, degrees.
   */
  export function degrees(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
    return (
      (Math.atan2(AutoMovieCoreVector3.length(AutoMovieCoreVector3.cross(a, b)), AutoMovieCoreVector3.dot(a, b)) *
        180) /
      Math.PI
    );
  }
}
