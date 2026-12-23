import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * A scalar field over the sample point of a procedural surface, written as an
 * expression of noise, lattice and shaping nodes.
 *
 * The sample point is measured in the surface's `scale`, so one unit is one
 * feature. Any texture is stated by combining nodes, without a change to the
 * engine: rings are a sine of a distance from a line, scales are a cell
 * distance through a ramp. `AutoMovieGeometryProceduralPattern` in the geometry
 * package builds the common ones.
 *
 * A node used in several places is written there again; the renderer computes
 * equal nodes once.
 */
export type IAutoMovieProceduralPattern =
  | IAutoMovieProceduralPattern.IConstant
  | IAutoMovieProceduralPattern.ICoordinate
  | IAutoMovieProceduralPattern.INoise
  | IAutoMovieProceduralPattern.ICells
  | IAutoMovieProceduralPattern.IRandom
  | IAutoMovieProceduralPattern.ICombination
  | IAutoMovieProceduralPattern.IFunction
  | IAutoMovieProceduralPattern.IRamp;

/** The nodes of a procedural pattern. */
export namespace IAutoMovieProceduralPattern {
  /** One number everywhere. */
  export interface IConstant {
    /** Discriminant. */
    type: "constant";

    /** The number. */
    value: number;
  }

  /** The sample point's component along a direction, `dot(point, direction)`. */
  export interface ICoordinate {
    /** Discriminant. */
    type: "coordinate";

    /**
     * The direction in the sampling space, nonzero. Its length scales the
     * coordinate, so a vector of length 100 makes features a hundredth as long
     * along it.
     */
    direction: IAutoMovieVector3;
  }

  /** Where a lattice node is read, each component a pattern of its own. */
  export interface IPlace {
    /** First lattice coordinate. */
    x: IAutoMovieProceduralPattern;

    /** Second lattice coordinate. */
    y: IAutoMovieProceduralPattern;

    /** Third lattice coordinate. */
    z: IAutoMovieProceduralPattern;
  }

  /** How octaves of noise are summed. */
  export interface IFractal {
    /**
     * The stream of random numbers read from the surface's seed. Octave `k`
     * reads stream `layer + k`, so nodes that must not repeat each other take
     * layers further apart than their octaves.
     *
     * @type uint32
     */
    layer: number;

    /**
     * How many noises are summed.
     *
     * @minimum 1
     * @type uint32
     */
    octaves: number;

    /**
     * Frequency of each octave relative to the one before.
     *
     * @exclusiveMinimum 0
     */
    lacunarity: number;

    /**
     * Amplitude of each octave relative to the one before.
     *
     * @exclusiveMinimum 0
     */
    gain: number;
  }

  /**
   * Octaves of gradient noise (Perlin 2002, "Improving noise", SIGGRAPH) over
   * unit cubes, divided by the sum of their amplitudes, within [-1, 1].
   */
  export interface INoise extends IFractal {
    /** Discriminant. */
    type: "noise";

    /** Where the noise is read. */
    at: IPlace;
  }

  /**
   * Distance to a feature point, one of which lies in each unit cube (Worley
   * 1996, "A cellular texture basis function", SIGGRAPH). The search covers the
   * cube read and its 26 neighbours.
   */
  export interface ICells {
    /** Discriminant. */
    type: "cells";

    /** Where the distance is read. */
    at: IPlace;

    /**
     * The stream of random numbers read from the surface's seed.
     *
     * @type uint32
     */
    layer: number;

    /** Which feature point: 1 the nearest, 2 the one after it. */
    nearest: 1 | 2;
  }

  /** One random number within [0, 1) for each unit cube. */
  export interface IRandom {
    /** Discriminant. */
    type: "random";

    /** Where the cube is read. */
    at: IPlace;

    /**
     * The stream of random numbers read from the surface's seed.
     *
     * @type uint32
     */
    layer: number;
  }

  /**
   * Several patterns made one: their `sum`, `product`, `minimum`, `maximum` or
   * `length`, the root of the sum of their squares.
   */
  export interface ICombination {
    /** Discriminant. */
    type: "sum" | "product" | "minimum" | "maximum" | "length";

    /**
     * The patterns combined.
     *
     * @minItems 1
     */
    of: IAutoMovieProceduralPattern[];
  }

  /**
   * One function of a pattern: `floor`, the whole number at or below it, or
   * `sine` of it in radians.
   */
  export interface IFunction {
    /** Discriminant. */
    type: "floor" | "sine";

    /** The argument. */
    of: IAutoMovieProceduralPattern;
  }

  /**
   * A piecewise linear curve of a pattern, constant before its first key and
   * after its last.
   */
  export interface IRamp {
    /** Discriminant. */
    type: "ramp";

    /** The argument. */
    of: IAutoMovieProceduralPattern;

    /**
     * The curve's keys, in strictly ascending `at`.
     *
     * @minItems 1
     */
    keys: IRampKey[];
  }

  /** One key of a ramp. */
  export interface IRampKey {
    /** The argument's value. */
    at: number;

    /** The curve's value there. */
    value: number;
  }
}
