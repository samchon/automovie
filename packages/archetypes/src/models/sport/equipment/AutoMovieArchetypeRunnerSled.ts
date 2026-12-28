import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { RUNNER_SLED_MODELS } from "../../../internal/sport-implements/RUNNER_SLED_MODELS";
import { RUNNER_SLED_REFERENCE } from "../../../internal/sport-implements/RUNNER_SLED_REFERENCE";
import { RUNNER_SLED_UNITS } from "../../../internal/sport-implements/RUNNER_SLED_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createRunnerSledArchetype } from "../../../internal/sport-implements/createRunnerSledArchetype";
import { declareRunnerSledPart } from "../../../internal/sport-parts/declareRunnerSledPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A snow sled on two steel runners that a seated rider steers. */
export namespace AutoMovieArchetypeRunnerSled {
  /**
   * A steel-runner sled: a birch deck on two runners, with a steering bar ahead
   * of the deck where the runners curl up.
   *
   * The sled runs forward along `+Z`, centred on the origin, its runners on the
   * snow at `y = 0`. A rider sits on `top` facing `+Z`, hips `seat` ahead of
   * the deck's rear edge, hands on the deck's side edges beside those hips and
   * feet against the steering bar, which turns about its middle. The runners
   * are straight and do not bend after the bar. Length, width, height and mass
   * are Paricon's, or a `specimen`'s own; the rest is an estimate.
   *
   * Use `detail: "high"` for a deck of slats and the worked edges of the steering bar and knees.
   *
   * @param params The sled model, the authored sizes and the scene id.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...sled } = params;
    return dressModel(
      createRunnerSledArchetype(sled, seed),
      detail,
      SPORT_DRESSES.runnerSled,
    );
  }

  /**
   * The affordance ids:
   *
   * - `top`: the deck's top, where the rider sits.
   * - `leftRail`, `rightRail`: the deck's side edges beside the seated hips, the
   *   rider's left (`+X`) and right hand's hold.
   * - `leftFoot`, `rightFoot`: the steering bar's rear face where the rider's
   *   feet push it, ledges along `X` that face back toward the rider. They turn
   *   with the bar.
   * - `steering`: the bar's joint, degrees about `+Y`; a positive turn, which the
   *   right foot pushes, points the sled to the rider's left.
   */
  export type Affordance =
    | "top"
    | "leftRail"
    | "rightRail"
    | "leftFoot"
    | "rightFoot"
    | "steering";

  /**
   * What a maker lists of a sled: `length` overall, `width` across the deck,
   * `height` from the snow to the deck's top, metres; `mass`, kilograms.
   */
  export type Listed = "length" | "width" | "height" | "mass";

  /**
   * The sizes that are the reference's unless the author states them:
   *
   * - `kneeInset`: how far in from a runner's ends its first and last knee
   *   stand, metres. The third stands at the middle.
   * - `steer`: how far the bar turns either way, degrees.
   */
  export type Shape = "kneeInset" | "steer";

  /**
   * The sizes the author states, metres:
   *
   * - `barDepth`: the steering bar's size along the sled.
   * - `deckThickness`: how thick the deck and the bar are.
   * - `inset`: how far the runners stand in from the deck's sides.
   * - `kneeLength`: each knee's size along the runner.
   * - `nose`: how far the sled reaches ahead of its deck.
   * - `runnerWidth`, `runnerHeight`: a runner's section.
   * - `seat`: how far the rider's hips lie ahead of the deck's rear edge.
   */
  export type Authored =
    | "barDepth"
    | "deckThickness"
    | "inset"
    | "kneeLength"
    | "nose"
    | "runnerWidth"
    | "runnerHeight"
    | "seat";

  /** Every measurement of the sled. */
  export type Dimension = Listed | Shape | Authored;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...RUNNER_SLED_REFERENCE,
    barDepth: 0.05,
    deckThickness: 0.02,
    inset: 0.05,
    kneeLength: 0.03,
    nose: 0.18,
    runnerWidth: 0.012,
    runnerHeight: 0.025,
    seat: 0.2,
  } as const;

  /** Each dimension's unit, which any model's figure for it shares. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RUNNER_SLED_UNITS;

  /**
   * Paricon's Flexible Flyer steel-runner sleds by their length, each 20.5 in
   * wide and 6.5 in tall:
   *
   * - `flexibleFlyer54`: the 54 in sled, 13 lb.
   * - `flexibleFlyer48`: the 48 in sled, 12 lb.
   * - `flexibleFlyer60`: the 60 in sled, 14 lb.
   */
  export type Model = keyof typeof RUNNER_SLED_MODELS;

  /**
   * Each sled's assembled figures: Paricon's items 1054,
   * 1048 and 1060, 54, 48 and 60 in long, each 20.5 in wide and 6.5 in high,
   * weighing 13, 12 and 14 lb (https://www.pariconsleds.com/classic-sleds).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Record<Listed, number>>>
  > = RUNNER_SLED_MODELS;

  /**
   * The parts that have a color of their own:
   *
   * - `runners`: the steel runners and what stands on them.
   * - `wood`: the deck and the steering bar.
   */
  export type Colored = "runners" | "wood";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.runnerSled;

  /**
   * The parameters: the sled model, the authored sizes and the scene id. A
   * `specimen` states what a maker would list; a listed sled brings its own.
   */
  export interface IParams
    extends
      Record<Authored, number>,
      Partial<Record<Listed | Shape, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Paricon's sled or `specimen`; a listed one, drawn from the seed, when absent. */
    model?: Model | "specimen";

    /** The model's id, unique in a scene; `runnerSled` when absent. */
    id?: string;
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>(RUNNER_SLED_MODELS),
  } as const;

  /** A runner sled as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly model?: Model;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a steel-runner snow sled as one part standing on its runners at `base`, facing `+Z`.
   *
   * Exposes `top`, `leftRail`, `rightRail`, `leftFoot`, `rightFoot` and `steering`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRunnerSledPart(params);
  }
}
