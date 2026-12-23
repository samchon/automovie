import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { castPhysicalShapeRay } from "../../internal/physical-shape/ray/castPhysicalShapeRay";
import { prepareCylinderCast } from "../../internal/physical-shape/ray/prepareCylinderCast";
import { preparePhysicalShapeCast } from "../../internal/physical-shape/ray/preparePhysicalShapeCast";

/**
 * Bounded rays against one collider or a cylinder, by its own planes and curves, or
 * against any signed distance field, by tracing.
 */
export namespace AutoMovieGeometryPhysicalShapeRay {
  /** The first traced point with its outward normal and sample. */
  export interface IHit<Sample> {
    /** The traced point, world metres. */
    point: IAutoMovieVector3;

    /** The outward unit normal there, world. */
    normal: IAutoMovieVector3;

    /** The field's sample there. */
    sample: Sample;
  }

  /** Where a ray meets a collider. */
  export interface IContact {
    /** Metres travelled from the start; zero for a start inside. */
    distance: number;

    /** The point of the ray at that distance, world metres. */
    point: IAutoMovieVector3;

    /**
     * The outward unit normal of the surface the ray enters through, world. For a
     * start inside it is the surface behind the start.
     */
    normal: IAutoMovieVector3;
  }

  /**
   * One ray against a placed collider.
   *
   * @param from The ray's start in metres.
   * @param direction The ray's nonzero direction, of any length.
   * @param reach The maximum travel in metres.
   * @returns The first contact, or undefined when the ray misses.
   */
  export type Cast = (
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
  ) => IContact | undefined;

  /**
   * Prepare exact rays against one collider of any kind.
   *
   * The entry is computed from the planes of a box or hull and the quadratic of
   * a ball or capsule. No tolerance or step count decides it.
   *
   * @param shape The collider, read once here.
   * @returns The casts for each pose of the body that carries it.
   */
  export function prepare(
    shape: IAutoMoviePhysicalShape,
  ): (pose: IAutoMovieRigidTransform) => Cast {
    return preparePhysicalShapeCast(shape);
  }

  /** A cylinder between two points, with flat ends square to its axis. */
  export interface ICylinder {
    /** The centre of one end, world metres. */
    from: IAutoMovieVector3;

    /** The centre of the other end, world metres, apart from the first. */
    to: IAutoMovieVector3;

    /** Metres, above zero. */
    radius: number;
  }

  /**
   * Prepare exact rays against a cylinder with flat ends, such as a pole, a drum or
   * a wheel. A collider with round ends is a capsule, which {@link prepare} takes.
   *
   * @param cylinder The cylinder, read once here.
   */
  export function prepareCylinder(cylinder: ICylinder): Cast {
    return prepareCylinderCast(cylinder);
  }

  /**
   * Sphere-trace a ray to the first surface of a signed distance field.
   *
   * A start inside, at a negative distance, hits at once. The normal is the
   * field's central difference there.
   *
   * @param read Signed metres and any caller metadata at a point.
   * @param from The ray's start in metres.
   * @param direction The ray's nonzero direction.
   * @param reach The maximum travel in metres.
   * @param tolerance The distance counted as touching the surface, metres. A ray
   *   along a surface takes up to `reach / tolerance` reads.
   * @returns The first hit within the tolerance and the reach.
   */
  export function cast<Sample extends ISample>(
    read: (point: IAutoMovieVector3) => Sample,
    from: IAutoMovieVector3,
    direction: IAutoMovieVector3,
    reach: number,
    tolerance: number,
  ): IHit<Sample> | undefined {
    return castPhysicalShapeRay(read, from, direction, reach, tolerance);
  }

  /** A field reading at a point. */
  export interface ISample {
    /** The signed distance to the surface, metres; negative inside. */
    distance: number;
  }
}
