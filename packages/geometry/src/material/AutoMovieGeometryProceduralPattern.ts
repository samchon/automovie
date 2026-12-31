import type {
  IAutoMovieProceduralPattern,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createProceduralFractal } from "../internal/procedural-material/createProceduralFractal";
import { createProceduralJoints } from "../internal/procedural-material/createProceduralJoints";
import { createProceduralRings } from "../internal/procedural-material/createProceduralRings";
import { createProceduralWeave } from "../internal/procedural-material/createProceduralWeave";

/**
 * Common procedural patterns written as nodes.
 *
 * Each builder returns plain data that `IAutoMovieProceduralSurface.pattern`
 * takes, and any other combination of nodes is as valid. Lengths are in
 * features, the unit the surface's `scale` states in metres.
 */
export namespace AutoMovieGeometryProceduralPattern {
  /**
   * Blotches or, stretched, streaks: octaves of noise about one half. Four
   * octaves at lacunarity 2 and gain 0.5 give plaster and clay; a stretch of
   * 100 along the brushing direction gives brushed metal.
   */
  export function fractal(props: IFractalProps): IAutoMovieProceduralPattern {
    return createProceduralFractal(props);
  }

  /**
   * Cells parted by joints, as masonry or scales: the difference of the two
   * nearest cell distances, zero on a joint, mixed with a share of noise. A
   * share of 0.25 gives rough stones.
   */
  export function joints(props: IJointsProps): IAutoMovieProceduralPattern {
    return createProceduralJoints(props);
  }

  /**
   * Rings one feature apart around a line through the sampling origin, moved by
   * noise. An amplitude of 0.3 over a wander of 4 rings gives wood with its
   * grain along the axis.
   */
  export function rings(props: IRingsProps): IAutoMovieProceduralPattern {
    return createProceduralRings(props);
  }

  /**
   * A plain weave of warp threads along the axis and weft threads across it, one
   * feature apart. Each thread is a squared-sine profile that passes over and
   * under by thread parity, and `jitter` is the largest share a thread's value is
   * lowered by; 0.2 gives cloth.
   *
   * The weft runs along `normalize(axis × Z)`, or along `normalize(axis × X)`
   * when the axis lies within 1e-6 of Z, so a cloth modelled in its XY plane
   * weaves in its own plane.
   */
  export function weave(props: IWeaveProps): IAutoMovieProceduralPattern {
    return createProceduralWeave(props);
  }

  /** Blotches, stretched along a direction when `stretch` is stated. */
  export interface IFractalProps extends IAutoMovieProceduralPattern.IFractal {
    /** Absent, the features are equally long in every direction. */
    stretch?: IStretch;
  }

  /** How much longer features are along a direction than across it. */
  export interface IStretch {
    /** The direction, nonzero. */
    axis: IAutoMovieVector3;

    /**
     * Length along the axis over length across it. The surface's `scale` states
     * the length along it.
     *
     * @exclusiveMinimum 0
     */
    ratio: number;
  }

  /** Cells and the noise mixed into them, on the stream after the cells'. */
  export interface IJointsProps extends IAutoMovieProceduralPattern.IFractal {
    /**
     * The share of noise in the value, within [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
    share: number;
  }

  /** Rings and the noise that moves them. */
  export interface IRingsProps extends IAutoMovieProceduralPattern.IFractal {
    /** The line's direction, nonzero. */
    axis: IAutoMovieVector3;

    /**
     * Largest displacement of a ring, in ring spacings.
     *
     * @minimum 0
     */
    amplitude: number;

    /**
     * Length over which the displacement changes, in ring spacings.
     *
     * @exclusiveMinimum 0
     */
    wander: number;
  }

  /** A plain weave. */
  export interface IWeaveProps {
    /** The warp's direction, nonzero. */
    axis: IAutoMovieVector3;

    /**
     * Largest share a thread's value is lowered by, within [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
    jitter: number;

    /**
     * The stream of the warp's jitter; the weft reads the one after it.
     *
     * @type uint32
     */
    layer: number;
  }
}
