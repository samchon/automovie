import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { castPhysicalShapeRay } from "../../internal/physical-shape/ray/castPhysicalShapeRay";
import { prepareCylinderCast } from "../../internal/physical-shape/ray/prepareCylinderCast";
import { preparePhysicalShapeCast } from "../../internal/physical-shape/ray/preparePhysicalShapeCast";
import { preparePhysicalShapeSurface } from "../../internal/physical-shape/ray/preparePhysicalShapeSurface";

/**
 * Bounded rays against one collider or a cylinder, by its own planes and curves, or
 * against any signed distance field, by tracing.
 */
export namespace AutoMovieGeometryPhysicalShapeRay {
  /** The first traced point with its outward normal and sample. */
  export interface IHit<Sample> {
    /** The traced point, world metres. */
    point: IAutoMovieVector3;

    /** World unit normal, or zero when the central difference vanishes. */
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

  /** The outermost point of a body in one direction. */
  export interface ISurfacePoint {
    /** The id of the shape it lies on. */
    shape: string;

    /** Metres from the asked point. */
    distance: number;

    /** The point, in the body's frame, metres. */
    point: IAutoMovieVector3;

    /** The outward unit normal of the surface there, in the body's frame. */
    normal: IAutoMovieVector3;
  }

  /** The outer surface of the shapes one body carries. */
  export interface ISurface {
    /** The shapes that have no surface. {@link read} answers as if they were absent. */
    readonly without: readonly IWithoutSurface[];

    /**
     * Read the outermost surface point in a direction.
     *
     * Each shape is a closed set and is read without an allowance. A tangent and a
     * start on the surface count. A surface behind the start does not, however
     * near. A caller that admits either within a tolerance of its own does so on a
     * miss. The point and the normal are worked out when they are first read.
     *
     * @param from Any point in the body's frame, metres, inside a shape or not.
     * @param direction The nonzero direction to look in, of any length.
     * @returns The point, or undefined where no shape lies in this direction.
     */
    readonly read: (
      from: IAutoMovieVector3,
      direction: IAutoMovieVector3,
    ) => ISurfacePoint | undefined;
  }

  /** A shape that has no surface to read. */
  export interface IWithoutSurface {
    /** Its id. */
    readonly shape: string;

    /** Why, such as that it encloses no volume. */
    readonly reason: string;
  }

  /**
   * Prepare to read the outer surface of a body in any direction, such as the side
   * of a hull, the sole of a foot or the roof of a car. How many other bodies are
   * joined to this one makes no difference.
   *
   * A shape without a surface does not keep the others from being read. The answer
   * names it.
   *
   * @param shapes All shapes the body carries, in its frame, read once here.
   * @throws {RangeError} When none of the shapes has a surface, naming each. A body
   *   without shapes is no error, and nothing is read on it.
   */
  export function prepareSurface(
    shapes: readonly IAutoMoviePhysicalShape[],
  ): ISurface {
    return preparePhysicalShapeSurface(shapes);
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
   *   along a surface can take a step for each tolerance of travel. A hit
   *   needs six additional samples for its normal.
   * @returns The first hit within the tolerance and the reach.
   * @throws When the field requires a smaller step than binary64 travel can represent.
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
