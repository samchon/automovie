import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * Where one {@link IAutoMovieDrawnSurfacePoint} is in one drawn frame.
 *
 * `ended` means the frame draws no triangle the point lies on: its object is
 * gone, shares its path with another, or has another topology.
 */
export type IAutoMovieTrackedPoint =
  | IAutoMovieTrackedPoint.IPlaced
  | IAutoMovieTrackedPoint.IEnded;

/** The two states of a tracked point. */
export namespace IAutoMovieTrackedPoint {
  /** The point has a place in the frame's scene. */
  export interface IPlaced {
    /**
     * - `visible`: nothing opaque is drawn in front of it.
     * - `occluded`: another drawn surface, or its own surface turned away, hides
     *   it.
     * - `offscreen`: it lies outside the camera's view volume.
     * - `unresolved`: only a surface the page cannot measure, such as a cutout
     *   or one displaced on the GPU, may hide it.
     */
    state: "visible" | "occluded" | "offscreen" | "unresolved";

    /**
     * Position from the picture's top left corner, in pixels, where the first
     * pixel's centre is 0.5. Null for a point that is not in front of the
     * camera.
     */
    pixel: IPixel | null;

    /** Depth along the camera's view axis, in metres. */
    depth: number;

    /** World position, in metres. */
    point: IAutoMovieVector3;
  }

  /** The frame draws no triangle the point lies on. */
  export interface IEnded {
    state: "ended";
  }

  /** A position in the picture, in pixels. */
  export interface IPixel {
    /** Pixels from the left edge. */
    x: number;

    /** Pixels from the top edge. */
    y: number;
  }
}
