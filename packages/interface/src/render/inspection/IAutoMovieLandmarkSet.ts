import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieDrawnSurfacePoint } from "./IAutoMovieDrawnSurfacePoint";

/**
 * A keypoint picture of a body as data: the points a video model was trained
 * on, where each lies on the body, and the shapes drawn between them.
 *
 * Any jointed body can have one: 22 points of a horse with its own lines, or
 * six joints of a robot arm. The names, the colours, the sizes and the order
 * are those of the picture's receiver, which reads a body by them.
 *
 * ```ts
 * const arm: IAutoMovieLandmarkSet = {
 *   id: "arm-2",
 *   label: "Robot arm",
 *   points: [
 *     { id: "shoulder", source: [{ type: "joint", joint: "base", weight: 1 }] },
 *     { id: "elbow", source: [{ type: "joint", joint: "boom", weight: 1 }] },
 *   ],
 *   layers: [
 *     [{ type: "line", from: "shoulder", to: "elbow", width: 4, color: [1, 0, 0] }],
 *     [{ type: "disc", at: "elbow", radius: 4, color: [1, 1, 1] }],
 *   ],
 * };
 * ```
 */
export interface IAutoMovieLandmarkSet {
  /** Name of the set in requests and records, such as `horse-22`. */
  readonly id: string;

  /** Name of the set for a person. */
  readonly label: string;

  /** The points, each by a name of its own. */
  readonly points: readonly IAutoMovieLandmarkSet.IPoint[];

  /**
   * What is drawn, from the back to the front. A layer is drawn for every body
   * before the next one begins, so the points of one body can lie over the
   * lines of another. Within a layer the shapes are drawn in their order.
   */
  readonly layers: readonly (readonly IAutoMovieLandmarkSet.IShape[])[];

  /**
   * Picture height in pixels at which the sizes of the shapes hold. They grow
   * and shrink with the picture's height; every picture has the sizes as they
   * stand when absent.
   *
   * @exclusiveMinimum 0
   */
  readonly height?: number;
}

/** The points and shapes of a landmark set. */
export namespace IAutoMovieLandmarkSet {
  /** One named point of a body. */
  export interface IPoint {
    /** Name of the point in the receiver's format. */
    readonly id: string;

    /**
     * Where the point is: the sum of these places by their weights, which add
     * up to one. Two joints of weight 0.5 give the point halfway between them,
     * and the weights 2 and -1 the point as far beyond the first as the second
     * lies before it. The point is absent while one of its places is.
     */
    readonly source: readonly ISource[];

    /**
     * Metres of its own body that may lie in front of the point. The point is
     * left out while a surface farther in front hides it, and with it every
     * line that ends there; drawn through every surface when absent.
     *
     * @minimum 0
     */
    readonly cover?: number;
  }

  /** A place on a body. */
  export type ISource = IJoint | ISurface;

  /** A place that moves with a joint. */
  export interface IJoint {
    /** Discriminates a place at a joint. */
    readonly type: "joint";

    /**
     * Name of the bone, or of the part of a body without bones. In a set that a
     * rig carries, the id of a link or a site of that rig.
     */
    readonly joint: string;

    /** The place in the joint's own frame, in metres; its origin when absent. */
    readonly offset?: IAutoMovieVector3;

    /** Share of this place in the point. */
    readonly weight: number;
  }

  /** A place on the body's surface. */
  export interface ISurface {
    /** Discriminates a place on a surface. */
    readonly type: "surface";

    /**
     * The place on the drawn surface. Its `path` is the one below the body, and
     * empty when the body itself is the drawn object.
     */
    readonly site: IAutoMovieDrawnSurfacePoint;

    /** Share of this place in the point. */
    readonly weight: number;
  }

  /** One shape of the picture. */
  export type IShape = IDisc | ISegment;

  /** A filled circle on a point. */
  export interface IDisc {
    /** Discriminates a circle. */
    readonly type: "disc";

    /** Id of the point at its centre. */
    readonly at: string;

    /**
     * Radius in pixels.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /** Fill colour. */
    readonly color: IColor;
  }

  /** A shape between two points; left out while either is absent. */
  export interface ISegment {
    /**
     * `line` is a bar of one width. `ellipse` is a filled ellipse whose long
     * axis runs from the one point to the other.
     */
    readonly type: "line" | "ellipse";

    /** Id of the point it starts at. */
    readonly from: string;

    /** Id of the point it ends at. */
    readonly to: string;

    /**
     * Width across at its widest, in pixels.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /** Fill colour. */
    readonly color: IColor;
  }

  /**
   * Red, green and blue of the picture's pixels, each from 0 to 1 as a file
   * stores it, before any rounding to a file's steps.
   */
  export type IColor = readonly [red: number, green: number, blue: number];
}
