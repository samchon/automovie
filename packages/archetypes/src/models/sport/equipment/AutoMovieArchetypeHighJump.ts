import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCrossbarPart } from "../../../internal/sport-parts/declareCrossbarPart";
import { declareHighJumpPart } from "../../../internal/sport-parts/declareHighJumpPart";
import { HIGH_JUMP_BANDS } from "../../../internal/track-apparatus/HIGH_JUMP_BANDS";
import { HIGH_JUMP_REFERENCE } from "../../../internal/track-apparatus/HIGH_JUMP_REFERENCE";
import { HIGH_JUMP_UNITS } from "../../../internal/track-apparatus/HIGH_JUMP_UNITS";
import { TRACK_DRESSES } from "../../../internal/track-apparatus/TRACK_DRESSES";
import { createHighJumpArchetype } from "../../../internal/track-apparatus/createHighJumpArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The uprights and crossbar of the high jump or the pole vault. */
export namespace AutoMovieArchetypeHighJump {
  /**
   * The kinds:
   *
   * - `highJump`: a high jump's uprights and crossbar.
   * - `poleVault`: a pole vault's standards, crossbar and planting box.
   */
  export type Kind = "highJump" | "poleVault";

  /**
   * What the bar's ends lie on: `supports`, a flat one on each upright, or `pegs` at
   * the end of an arm from each.
   */
  export type Holds = "supports" | "pegs";

  /**
   * The affordance ids:
   *
   * - `bar`: the crossbar's axis, a bar along `+X` facing up.
   * - `box`: the planting box, the socket at the stop board's foot; absent without
   *   one.
   */
  export type Affordance = "bar" | "box";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the crossbar's top above the floor, the height jumped.
   * - `length`: the crossbar's, over both end pieces.
   * - `diameter`: the crossbar's round part.
   * - `endLength`, `endWidth`: an end piece, flat at the bar's middle.
   * - `span`: between the inner sides of the uprights that carry supports, or of the
   *   pegs.
   * - `above`: the uprights' tops over the bar.
   * - `uprightDiameter`: an upright.
   * - `supportLength`, `supportWidth`, `supportThickness`: a support, its length
   *   toward the other upright.
   * - `uprightSpan`: between the inner sides of the uprights whose arms hold pegs.
   * - `armDiameter`: an arm from an upright to its peg.
   * - `pegDiameter`, `pegLength`: a peg, from its backing toward the landing area.
   * - `pegBacking`: how far the backing stands above the peg.
   * - `baseLength`, `baseWidth`, `baseHeight`: a standard's foot along the run-up,
   *   across it and up.
   * - `setback`: the bar beyond the zero line at the origin; none in a high jump.
   * - `plateThickness`: the box's plates.
   * - `boxLength`, `boxFloor`, `boxDepth`: the planting box's length at runway
   *   level, its floor's length along its slope and the stop board's foot below
   *   the runway.
   * - `boxWidth`, `boxEnd`, `boxTop`: the box's width at its front, at the stop
   *   board's foot and at the stop board's top edge.
   * - `mass`: the apparatus, kilograms.
   */
  export type Dimension =
    | "height"
    | "length"
    | "diameter"
    | "endLength"
    | "endWidth"
    | "span"
    | "above"
    | "uprightDiameter"
    | "uprightSpan"
    | "supportLength"
    | "supportWidth"
    | "supportThickness"
    | "armDiameter"
    | "pegDiameter"
    | "pegLength"
    | "pegBacking"
    | "baseLength"
    | "baseWidth"
    | "baseHeight"
    | "setback"
    | "plateThickness"
    | "boxLength"
    | "boxFloor"
    | "boxDepth"
    | "boxWidth"
    | "boxEnd"
    | "boxTop"
    | "mass";

  /**
   * The parameters: the kind, and any free dimension the author states.
   *
   * An apparatus without a kind is its author's own, such as a school's. The rules do
   * not bound it, and each size without a reference is then required.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<
      "upright" | "bar" | "end" | "box",
      string
    >>>;
    /** Density relative to the unweighted parts of this model. */
    uprightDensity: number;
    /** Density relative to the unweighted parts of this model. */
    barDensity: number;
    height: number;
    mass: number;
    uprightDiameter: number;
    /** Which event's apparatus; its author's own when absent. */
    kind?: Kind;
    /** What the bar lies on; the kind's when absent, and `supports` without one. */
    holds?: Holds;
    /**
     * Whether a planting box is sunk in the runway; as the kind has it when absent,
     * and none without a kind. Its `plateThickness` is then required.
     */
    box?: boolean;
    /**
     * Energy of a touch that knocks the bar off its supports, joules; the bar
     * stays when absent.
     *
     * @exclusiveMinimum 0
     */
    dislodge?: number;

    /** The model's id, unique in a scene; `highJump` when absent. */
    id?: string;
  }

  /**
   * A vertical jump's apparatus: the high jump's two uprights and crossbar, or
   * the pole vault's standards, crossbar and planting box.
   *
   * The jumper approaches along `+Z`. A high jump's uprights stand either side
   * of the origin along `X` with the crossbar across them. A pole vault's box
   * is sunk in the runway ahead of the origin: its stop board's top edge, the
   * zero line, lies on `X` at the origin, the box reaching back `boxLength`
   * along `-Z` at runway level. Its floor slopes down `boxDepth` to the stop
   * board's foot and narrows from `boxWidth` to `boxEnd`, and its two sides lean
   * out to the runway. Its standards stand the drawn setback beyond the zero
   * line, each holding the crossbar's end on a peg at the end of a horizontal
   * arm.
   *
   * The crossbar lies loose on its supports. A touch of `dislodge` joules takes it
   * off as the fragment `barOff`.
   *
   * `bar` is the crossbar's axis, a bar along `+X` facing up: its height is the
   * one a jump reads and its length the bar's. A pole vault also declares
   * `box`, the socket at the stop board's foot where the pole's tip plants,
   * `+Y` up out of the box. The landing area is its own archetype
   * (`AutoMovieArchetypeLandingMat`), placed beyond the bar on `+Z`.
   *
   * Use `detail: "high"` for a banded crossbar, capped uprights and the edges of their feet.
   *
   * @param params The kind, and any dimension the
   *   author fixes; `height` is the bar's.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeHighJump.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHighJump.Affordance,
    AutoMovieArchetypeHighJump.Dimension
  > {
    const { detail, ...jump } = params;
    return dressModel(
      createHighJumpArchetype(jump, seed),
      detail,
      TRACK_DRESSES.highJump,
    );
  }

  /** What each size is where its author says nothing, by kind. */
  export const REFERENCE = {
    highJump: {
      ...HIGH_JUMP_REFERENCE.highJump,
      uprightDensity: 2,
      barDensity: 0.3,
      height: 1,
      mass: 20,
      uprightDiameter: 0.05,
    },
    poleVault: {
      ...HIGH_JUMP_REFERENCE.poleVault,
      uprightDensity: 2,
      barDensity: 0.3,
      height: 2,
      mass: 60,
      uprightDiameter: 0.05,
      plateThickness: 0.02,
    },
  } as const;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HIGH_JUMP_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = HIGH_JUMP_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      highJump: true,
      poleVault: true,
    }),
  } as const;

  /** A crossbar that is one part, each size as {@link Dimension} describes it. */
  export interface IBarParams
    extends
      Readonly<
        Partial<Record<"length" | "diameter" | "endLength" | "endWidth", PartMeasure>>
      > {
    /** The event whose rule gives the sizes that are left out; `highJump` when absent. */
    readonly kind?: Kind;

    /** The bar, kilograms; the most that the rule allows when absent. */
    readonly barKg?: PartMeasure;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<"bar" | "end", string>>>;
  }

  /** An apparatus that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Omit<IBarParams, "colors">,
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What the bar lies on; the event's own when absent. */
    readonly holds?: Holds;

    /** Whether a planting box is sunk in the runway; as the event has it when absent. */
    readonly box?: boolean;

    /**
     * Whether the crossbar is part of it; true when absent. Without it the bar is a thing of
     * its own, the {@link crossbarPart} that a scene lays on the port `bar`, from where a
     * jumper can knock it off.
     */
    readonly crossbar?: boolean;

    /** The apparatus without its bar, kilograms; 18 for a high jump and 58 for a pole vault. */
    readonly massKg?: PartMeasure;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    readonly colors?: Readonly<
      Partial<Record<"upright" | "bar" | "end" | "box", string>>
    >;
  }

  /**
   * Declare a vertical jump's apparatus as one part that stands about `base`, the jumper coming
   * along `+Z` as {@link create} describes it.
   *
   * The site `bar` is the crossbar's axis, `+Y` up and `+X` along it, and `box` the foot of the
   * stop board that a pole is planted at.
   *
   * @param params The event and any size in place of its rule's or of {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHighJumpPart(crossbarPart, params);
  }

  /**
   * Declare a crossbar as one part of its own along `X`, its `base` at the middle of the bar
   * and level with the flat faces of its ends.
   *
   * @param params The event and any size in place of its rule's.
   */
  export function crossbarPart(params?: IBarParams): IAutoMoviePartAssembly {
    return declareCrossbarPart(params);
  }
}
