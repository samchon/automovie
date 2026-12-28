import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareStartingBlockPart } from "../../../internal/sport-parts/declareStartingBlockPart";
import { STARTING_BLOCK_MODELS } from "../../../internal/track-apparatus/STARTING_BLOCK_MODELS";
import { STARTING_BLOCK_REFERENCE } from "../../../internal/track-apparatus/STARTING_BLOCK_REFERENCE";
import { STARTING_BLOCK_UNITS } from "../../../internal/track-apparatus/STARTING_BLOCK_UNITS";
import { TRACK_DRESSES } from "../../../internal/track-apparatus/TRACK_DRESSES";
import { createStartingBlockArchetype } from "../../../internal/track-apparatus/createStartingBlockArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The starting blocks a sprinter pushes off from. */
export namespace AutoMovieArchetypeStartingBlock {
  /**
   * A sprinter's starting block: a rail along the lane with a front and a rear
   * foot plate.
   *
   * The rail runs back along `-Z` from its front end at the origin, the runner
   * facing `+Z`. The front plate stands `setback` behind the front end and the
   * rear plate `spacing` behind that, each tilted back by `angle` from upright
   * and set to its own side of the rail. The front plate stands on the side of
   * `frontFoot`, `+X` being the runner's left. `front` and `rear` are the
   * plates the soles press, each `+Y` out of its plate toward the sole and `+X`
   * across the foot. Each plate slides along the rail with its clamp, and pins
   * under the rail go into the track.
   *
   * Use `detail: "high"` for a toothed rail, pointed spikes and ribbed rubber covers.
   *
   * @param params The block's model and any setting the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStartingBlock.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStartingBlock.Affordance,
    AutoMovieArchetypeStartingBlock.Dimension
  > {
    const { detail, ...block } = params;
    return dressModel(
      createStartingBlockArchetype(block, seed),
      detail,
      TRACK_DRESSES.startingBlock,
    );
  }

  /**
   * Polanik's competition starting blocks, each picked whole, and an author's
   * own:
   *
   * - `PBS-01`: an 850 by 75 mm rail and 115 by 190 mm plates, 7.7 kg.
   * - `PBS15-02-W`: a 908 by 80 mm rail and 130 by 245 mm plates, 5.4 kg.
   * - `specimen`: another block, whose `rail`, `railLength`, `plateWidth`,
   *   `plateHeight` and `mass` are then required.
   */
  export type Model = keyof typeof STARTING_BLOCK_MODELS | "specimen";

  /**
   * Each block's figures, metres and kilograms: the steel
   * PBS-01 "with an 85 x 7.5 cm centre bar and 19 x 11.5 cm footplates, 7.7 kg"
   * (https://www.athleticsdirect.co.uk/product/polanik-competition-steel-starting-blocks);
   * the aluminium PBS15-02-W "with a 90.8 x 8 cm bar and 24.5 x 13 cm plates,
   * 5.4 kg"
   * (https://www.athleticsdirect.co.uk/product/polanik-competition-aluminium-starting-block).
   * A plate's larger figure is its height along the face, its smaller its width
   * across the foot.
   */
  export const MODELS: Readonly<
    Record<
      Exclude<Model, "specimen">,
      Readonly<Partial<Record<Dimension, number>>>
    >
  > = STARTING_BLOCK_MODELS;

  /** What each size is where its author says nothing. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...STARTING_BLOCK_REFERENCE,
    setback: 0.1,
    spacing: 0.25,
    angle: 25,
    plateThickness: 0.02,
  };

  /**
   * The affordance ids:
   *
   * - `front`: the front plate's face.
   * - `rear`: the rear plate's face.
   * - `frontSlide`, `rearSlide`: a plate's slide with its clamp along the rail,
   *   forward. Each has half of the free rail between the two clamps.
   */
  export type Affordance = "front" | "rear" | "frontSlide" | "rearSlide";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `setback`: the front plate behind the rail's front end.
   * - `spacing`: the rear plate behind the front plate.
   * - `angle`: the plates tilted back from upright, degrees.
   * - `rearAngle`: the rear plate's own tilt; the front one's when absent.
   * - `rail`, `railLength`: the bar's width and length.
   * - `railHeight`: the bar's height; half its width when absent, an estimated
   *   proportion.
   * - `plateWidth`, `plateHeight`: each plate across the foot and along its face.
   * - `plateThickness`: a plate; `coverThickness`: the rubber on its face.
   * - `clampLength`, `clampHeight`: a clamp along the rail and up.
   * - `spikeLength`, `spikeDiameter`: a pin under the rail.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "setback"
    | "spacing"
    | "angle"
    | "rearAngle"
    | "rail"
    | "railHeight"
    | "railLength"
    | "plateWidth"
    | "plateHeight"
    | "plateThickness"
    | "coverThickness"
    | "clampLength"
    | "clampHeight"
    | "spikeLength"
    | "spikeDiameter"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = STARTING_BLOCK_UNITS;

  /** The settings a sprinter adjusts. */
  export type Setting = "setback" | "spacing" | "angle" | "rearAngle";

  /**
   * The parameters: the block, and any setting fixed to a value inside its
   * band.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<
      "rail" | "fitting" | "plate" | "cover",
      string
    >>>;
    setback: number;
    spacing: number;
    angle: number;
    plateThickness: number;
    /**
     * The block. When absent, a seed draws one of Polanik's, or it is the author's own
     * where they state every size that a `specimen` needs.
     */
    model?: Model;
    /** The foot that the front plate is set for; the right one when absent. */
    frontFoot?: "left" | "right";
    /**
     * How many pins the rail stands on; 5 when absent, an estimated count.
     *
     * @type uint32
     * @minimum 1
     */
    spikes?: number;

    /** The model's id, unique in a scene; `startingBlock` when absent. */
    id?: string;
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Exclude<Model, "specimen">>({
      "PBS-01": true,
      "PBS15-02-W": true,
    }),
  } as const;

  /** A block that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The block whose sizes are taken where none is stated; `PBS-01` when absent. */
    readonly model?: Exclude<Model, "specimen">;

    /** The foot that the front plate is set for; the right one when absent. */
    readonly frontFoot?: "left" | "right";

    /**
     * How many pins the rail stands on; 5 when absent, an estimated count.
     *
     * @type uint32
     * @minimum 1
     */
    readonly spikes?: number;

    /** The whole block, kilograms; that of its model when absent. */
    readonly massKg?: PartMeasure;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    readonly colors?: Readonly<
      Partial<Record<"rail" | "fitting" | "plate" | "cover", string>>
    >;
  }

  /**
   * Declare a starting block as one part that lies back along `-Z` from `base`, the middle of
   * the front end of its rail on the track, as {@link create} describes it.
   *
   * The sites are `front` and `rear`, the plates that the soles press. The controls `frontSlide`
   * and `rearSlide` move a plate with its clamp along the rail, metres forward from its setting.
   *
   * @param params The block and any size in place of its model's or of {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareStartingBlockPart(params);
  }
}
