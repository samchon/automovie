import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { DRAGGED_DIMENSIONS } from "../../../internal/wheeled-carriages/DRAGGED_DIMENSIONS";
import { DRAGGED_UNITS } from "../../../internal/wheeled-carriages/DRAGGED_UNITS";
import { createDraggedArchetype } from "../../../internal/wheeled-carriages/createDraggedArchetype";

/**
 * Declares a load that a horse draws along the ground, such as a plough, a harrow, a
 * log or a sledge.
 */
export namespace AutoMovieArchetypeDragged {
  /**
   * A load drawn along the ground by a horse's traces rather than rolled on
   * wheels: a walking mouldboard plough, a harrow, a chained log or a sledge on
   * runners.
   *
   * The load stands with its front toward `+Z` and its ground contact on `Y=0`:
   * the plough's share and landside, the harrow's tines, the log's underside,
   * the sledge's runners. Its `coupling` is the clevis, chain ring or bar its
   * whippletree is hooked to, at the front on the centreline. A plough carries
   * two `leftHandle` and `rightHandle` grips behind it, `+X` the ploughman's
   * left, and its `share`, the share's point at the furrow bottom, the frame a
   * working depth is read at; a sledge carries a `bed` it is loaded on. The author supplies the actual spans and mass.
   *
   * @param params The kind, any dimension the author fixes, and the load's
   *   mass.
   * @returns A declaration of the implement at rest.
   */
  export function create(
    params: AutoMovieArchetypeDragged.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDragged.Affordance,
    AutoMovieArchetypeDragged.Dimension
  > {
    return createDraggedArchetype(params);
  }

  /**
   * The kinds of ground-drawn load:
   *
   * - `plough`: a walking mouldboard plough with two handles.
   * - `harrow`: a harrow dragged on its tines.
   * - `log`: a chained log.
   * - `sledge`: a sledge on runners with a bed to load.
   */
  export type Kind = "plough" | "harrow" | "log" | "sledge";

  /**
   * The contacts: `coupling` at the front, a plough's `leftHandle`,
   * `rightHandle` and `share`, a sledge's `bed`.
   */
  export type Affordance =
    | "coupling"
    | "leftHandle"
    | "rightHandle"
    | "share"
    | "bed";

  /**
   * The dimensions, metres unless stated: `length` along the load, `width`
   * across it (a log's diameter, a plough's share width), `height` of the
   * coupling or the frame, sledge `bedLength`, a plough's `handleHeight` and `handleSpread`, and
   * `mass` in kilograms.
   *
   * What the load is built of, each of them estimated until its author states it:
   *
   * - Of a plough: `shareLength` and `shareDepth`, how long and thick its share
   *   is; `mouldboardLength` and `mouldboardHeight`; `beamRise`, the height at
   *   which the beam and the handles meet the standard; `beamDiameter` and
   *   `handleDiameter`; `standardWidth`, the side of that square standard;
   *   `mouldboardSheet` and `mouldboardBehind`, how thick the mouldboard is and how far
   *   behind the share's middle it stands; `gripLength`, the hand's place at a handle's
   *   end.
   * - Of a harrow: `barWidth` and `barHeight`, the section of its frame's bars,
   *   and `tineDiameter`.
   * - Of a sledge: `runnerWidth` and `runnerHeight`, and `bedThickness`.
   */
  export type Dimension =
    | "length"
    | "width"
    | "bedLength"
    | "height"
    | "handleHeight"
    | "handleSpread"
    | PloughDimension
    | HarrowDimension
    | SledgeDimension
    | "mass";

  /** What an author may color: the iron and the wood. */
  export type Colored = "metal" | "wood";

  /** What a plough is built of, metres. */
  export type PloughDimension =
    | "shareLength"
    | "shareDepth"
    | "mouldboardLength"
    | "mouldboardHeight"
    | "beamRise"
    | "beamDiameter"
    | "handleDiameter"
    | "standardWidth"
    | "mouldboardSheet"
    | "mouldboardBehind"
    | "gripLength";

  /** What a harrow is built of, metres. */
  export type HarrowDimension = "barWidth" | "barHeight" | "tineDiameter";

  /** What a sledge is built of, metres. */
  export type SledgeDimension = "runnerWidth" | "runnerHeight" | "bedThickness";

  /** How many tines a harrow has. */
  export interface ITines {
    /**
     * Bars along the harrow, each with its own tines.
     *
     * @type uint32
     * @minimum 1
     */
    bars: number;

    /**
     * Tines in each bar.
     *
     * @type uint32
     * @minimum 1
     */
    each: number;
  }

  /** Every dimension, in declaration order. */
  export const DIMENSIONS: readonly Dimension[] = DRAGGED_DIMENSIONS;

  /** Measure only the spans present on the selected implement. */
  export type IParams = {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** Colors in place of the authored ones. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
    mass: number;
    length: number;
    width: number;
  } & (
    | { kind: "log" }
    | ({
        kind: "harrow";
        height: number;

        /** The harrow's tines; five bars of four when absent. */
        tines?: ITines;
      } & Partial<Record<HarrowDimension, number>>)
    | ({ kind: "sledge"; height: number; bedLength: number } & Partial<
        Record<SledgeDimension, number>
      >)
    | ({
        kind: "plough";
        height: number;
        handleHeight: number;
        handleSpread: number;
      } & Partial<Record<PloughDimension, number>>)
  );

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = DRAGGED_UNITS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      plough: true,
      harrow: true,
      log: true,
      sledge: true,
    }),
  } as const;
}
