import type {
  IAutoMovieProceduralPattern,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryMaterial } from "./AutoMovieGeometryMaterial";
import { proceduralFrame } from "../internal/procedural-material/proceduralFrame";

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
    return centred({
      type: "noise",
      ...octaves(props),
      at: props.stretch === undefined ? space(1) : stretched(props.stretch),
    });
  }

  /**
   * Cells parted by joints, as masonry or scales: the difference of the two
   * nearest cell distances, zero on a joint, mixed with a share of noise. A
   * share of 0.25 gives rough stones.
   */
  export function joints(props: IJointsProps): IAutoMovieProceduralPattern {
    const { share }: IJointsProps = props;
    function distance(nearest: 1 | 2): IAutoMovieProceduralPattern {
      return { type: "cells", at: space(1), layer: props.layer, nearest };
    }
    return {
      type: "sum",
      of: [
        product(
          constant(1 - share),
          clamped({
            type: "sum",
            of: [distance(2), product(constant(-1), distance(1))],
          }),
        ),
        product(
          constant(share),
          fractal({ ...props, layer: props.layer + 1 }),
        ),
      ],
    };
  }

  /**
   * Rings one feature apart around a line through the sampling origin, moved by
   * noise. An amplitude of 0.3 over a wander of 4 rings gives wood with its
   * grain along the axis.
   */
  export function rings(props: IRingsProps): IAutoMovieProceduralPattern {
    const frame: AutoMovieGeometryMaterial.IProceduralFrame = proceduralFrame(
      props.axis,
    );
    const radius: IAutoMovieProceduralPattern = {
      type: "sum",
      of: [
        {
          type: "length",
          of: [coordinate(frame.across, 1), coordinate(frame.normal, 1)],
        },
        product(constant(props.amplitude), {
          type: "noise",
          ...octaves(props),
          at: space(1 / props.wander),
        }),
      ],
    };

    // The cosine of a turn per ring, from its valley on the line.
    return {
      type: "sum",
      of: [
        constant(0.5),
        product(constant(-0.5), {
          type: "sine",
          of: {
            type: "sum",
            of: [product(constant(2 * Math.PI), radius), constant(Math.PI / 2)],
          },
        }),
      ],
    };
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
    const frame: AutoMovieGeometryMaterial.IProceduralFrame = proceduralFrame(
      props.axis,
    );
    const along: IAutoMovieProceduralPattern = coordinate(frame.along, 1);
    const across: IAutoMovieProceduralPattern = coordinate(frame.across, 1);

    // One thread system: `position` counts its threads and `run` follows one.
    function threads(
      position: IAutoMovieProceduralPattern,
      run: IAutoMovieProceduralPattern,
      side: number,
      layer: number,
    ): IAutoMovieProceduralPattern {
      const index: IAutoMovieProceduralPattern = { type: "floor", of: position };
      const profile: IAutoMovieProceduralPattern = {
        type: "sine",
        of: product(constant(Math.PI), {
          type: "sum",
          of: [position, product(constant(-1), index)],
        }),
      };

      // One on even threads and minus one on odd ones.
      const parity: IAutoMovieProceduralPattern = {
        type: "sum",
        of: [
          constant(1),
          product(constant(-2), index),
          product(constant(4), {
            type: "floor",
            of: product(constant(0.5), index),
          }),
        ],
      };
      return product(
        profile,
        profile,
        {
          type: "sum",
          of: [
            constant(0.5),
            product(constant(0.5 * side), parity, {
              type: "sine",
              of: product(constant(Math.PI), run),
            }),
          ],
        },
        {
          type: "sum",
          of: [
            constant(1 - props.jitter),
            product(constant(props.jitter), {
              type: "random",
              at: { x: index, y: constant(0), z: constant(0) },
              layer,
            }),
          ],
        },
      );
    }
    return {
      type: "maximum",
      of: [
        threads(across, along, 1, props.layer),
        threads(along, across, -1, props.layer + 1),
      ],
    };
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

  function octaves(
    props: IAutoMovieProceduralPattern.IFractal,
  ): IAutoMovieProceduralPattern.IFractal {
    return {
      layer: props.layer,
      octaves: props.octaves,
      lacunarity: props.lacunarity,
      gain: props.gain,
    };
  }

  function constant(value: number): IAutoMovieProceduralPattern {
    return { type: "constant", value };
  }

  function product(
    ...of: IAutoMovieProceduralPattern[]
  ): IAutoMovieProceduralPattern {
    return { type: "product", of };
  }

  function coordinate(
    axis: readonly [number, number, number],
    factor: number,
  ): IAutoMovieProceduralPattern {
    return {
      type: "coordinate",
      direction: {
        x: factor * axis[0],
        y: factor * axis[1],
        z: factor * axis[2],
      },
    };
  }

  function space(factor: number): IAutoMovieProceduralPattern.IPlace {
    return {
      x: coordinate([1, 0, 0], factor),
      y: coordinate([0, 1, 0], factor),
      z: coordinate([0, 0, 1], factor),
    };
  }

  function stretched(props: IStretch): IAutoMovieProceduralPattern.IPlace {
    const frame: AutoMovieGeometryMaterial.IProceduralFrame = proceduralFrame(
      props.axis,
    );
    return {
      x: coordinate(frame.along, 1),
      y: coordinate(frame.across, props.ratio),
      z: coordinate(frame.normal, props.ratio),
    };
  }

  function centred(
    noise: IAutoMovieProceduralPattern,
  ): IAutoMovieProceduralPattern {
    return { type: "sum", of: [constant(0.5), product(constant(0.5), noise)] };
  }

  function clamped(
    value: IAutoMovieProceduralPattern,
  ): IAutoMovieProceduralPattern {
    return {
      type: "minimum",
      of: [constant(1), { type: "maximum", of: [constant(0), value] }],
    };
  }
}
