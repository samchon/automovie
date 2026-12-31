import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCordPart } from "../../../internal/hand-prop-parts/declareCordPart";
import { CORD_UNITS } from "../../../internal/textile-geometry/CORD_UNITS";
import { createCord } from "../../../internal/textile-geometry/createCord";
import * as CordPrimitive from "../../../primitives/media/AutoMovieArchetypeCord";

/** A line held in the hands: a rope or a shoelace. */
export namespace AutoMovieArchetypeCord {
  /**
   * A line held in the hands: a rope or a shoelace.
   *
   * It lies straight on the floor along `X`, centred over the origin, its axis
   * one radius up: the line at rest, unstrained. With its `matter` it is limp, and
   * its ends `firstEnd` and `secondEnd` move with it. Without, it is a straight
   * stiff bar.
   *
   * @param params The measured specimen and its source.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeCord.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCord.Affordance,
    AutoMovieArchetypeCord.Dimension
  > {
    return createCord(params, seed);
  }

  /**
   * The straight line as a composable part, the rope of {@link REFERENCE} where the
   * author states no other.
   *
   * It lies as {@link create} lays it. Each end is a site to hold and a port of the same name
   * that points out past the end, where a device or a bollard is joined.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCordPart(params, REFERENCE);
  }

  /** Common points of a primitive cord in its frame. */
  export type IBaseInput = CordPrimitive.AutoMovieArchetypeCord.IBaseInput;

  /** Inputs of a primitive round cord through local points. */
  export type IRoundInput = CordPrimitive.AutoMovieArchetypeCord.IRoundInput;

  /** Inputs of a primitive flat cord through local points. */
  export type IFlatInput = CordPrimitive.AutoMovieArchetypeCord.IFlatInput;

  /** Declare a primitive round cord through local points. */
  export const round = CordPrimitive.AutoMovieArchetypeCord.round;

  /** Declare a primitive flat cord through local points. */
  export const flat = CordPrimitive.AutoMovieArchetypeCord.flat;

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference line of a model, metres and `kg/m`. */
  export interface IPartParams
    extends Readonly<Partial<Record<Dimension, PartMeasure>>> {
    /** Measured properties of the line. Omit for a rigid line. */
    readonly matter?: IAutoMovieModelLine.IMatter;

    /** The line; `rope` when absent. */
    readonly model?: Model;
  }

  /**
   * The lines:
   *
   * - `rope`: a fibre rope pulled hand over hand.
   * - `lace`: a shoelace.
   */
  export type Model = "rope" | "lace";

  /** Every model. */
  export const MODELS: readonly Model[] = ["rope", "lace"];

  /**
   * The affordance ids, `firstEnd` at the `+X` end and `secondEnd` at the `-X`
   * end: each a handle at that end of the line, on its axis, `+X` along the line
   * out past the end and `+Y` up, held round the line's diameter, a rope in a
   * power grip and a lace in a precision pinch.
   */
  export type Affordance = "firstEnd" | "secondEnd";

  /**
   * The free dimensions:
   *
   * - `length`: end to end, metres.
   * - `diameter`: the line's thickness, metres.
   * - `linearMass`: its mass per metre, `kg/m`.
   */
  export type Dimension = "length" | "diameter" | "linearMass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CORD_UNITS;

  /** All measurements describe the same unstrained line. */
  export interface IParams extends Record<Dimension, number> {
    model: Model;
    id: string;
    location?: IAutoMovieCompilerLocation;

    /** What it is called, such as a string; the model's name when absent. */
    name?: string;

    /** Color of the line, as `#rrggbb`; the model's when absent. */
    color?: string;

    /** What was measured of the line's whole cross section; stiff when absent. */
    matter?: IAutoMovieModelLine.IMatter;
  }

  /** Neither line has a sourced sampling range. */
  export const BANDS = { rope: {}, lace: {} } as const;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: MODELS } as const;

  /**
   * Reference specimen measurements for each line model, for display and for
   * callers without a measured cord.
   */
  export const REFERENCE: Readonly<
    Record<Model, Readonly<Pick<IParams, "id" | Dimension>>>
  > = {
    rope: { id: "rope", length: 9, diameter: 0.02, linearMass: 0.25 },
    lace: { id: "lace", length: 1.2, diameter: 0.004, linearMass: 0.00175 },
  };
}
