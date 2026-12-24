import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Explicit shadow-map resolution, bias and clip controls for supported punctual
 * sources.
 */
export interface IAutoMovieLightShadow {
  /**
   * Square shadow-map resolution, a positive safe integer. A directional light
   * without fixed coverage has up to four maps of this size.
   *
   * @type int64
   * @minimum 1
   * @maximum 9007199254740991
   */
  mapSize: number;

  /** Depth bias used to suppress surface acne. */
  bias: number;

  /**
   * Normal-relative depth bias. A directional light without fixed coverage adds
   * what its texels need.
   */
  normalBias: number;

  /**
   * Positive shadow-camera near distance. Like `far`, it has no effect on a
   * directional light without fixed coverage.
   *
   * @exclusiveMinimum 0
   */
  near: number;

  /** Shadow-camera far distance, greater than `near`. */
  far: number;

  /**
   * Diameter of the light's source: metres for a point or spot light, degrees of
   * the sky for a directional one, such as 0.53 for the sun. A larger source
   * draws a softer shadow. Only the `"soft"` filter of the scene's shadows reads
   * it; absent, the source is a point and the edge is sharp. An area light is as
   * large as its panel, whatever stands here.
   *
   * @minimum 0
   */
  sourceSize?: number;

  /**
   * Optional fixed coverage for a shadow-casting directional light. Omitted, the
   * coverage follows what each camera sees.
   */
  directional?: IAutoMovieLightShadow.IDirectional;
}

/** Orthographic shadow camera placement. */
export namespace IAutoMovieLightShadow {
  /**
   * The camera looks along the source's local negative Z. Right is forward
   * cross world +Y. At vertical aim the renderer uses world +X for right.
   * The four image-plane limits are signed metres relative to the anchor.
   */
  export interface IDirectional {
    /** World-space camera origin in metres, independent of the viewer. */
    anchor: IAutoMovieVector3;
    /** Minimum horizontal coordinate. */
    left: number;
    /** Maximum horizontal coordinate, strictly greater than left. */
    right: number;
    /** Minimum vertical coordinate. */
    bottom: number;
    /** Maximum vertical coordinate, strictly greater than bottom. */
    top: number;
  }
}
