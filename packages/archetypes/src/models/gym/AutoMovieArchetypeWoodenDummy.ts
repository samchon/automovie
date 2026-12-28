import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareWoodenDummyPart } from "../../internal/gym-parts/declareWoodenDummyPart";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { WOODEN_DUMMY_UNITS } from "../../internal/training-apparatus/WOODEN_DUMMY_UNITS";
import { createWoodenDummyArchetype } from "../../internal/training-apparatus/createWoodenDummyArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A wing chun wooden dummy, the armed post of martial arts training. */
export namespace AutoMovieArchetypeWoodenDummy {
  /**
   * A wing chun wooden dummy: an upright trunk with two upper arms, a middle arm
   * below them and one leg angled down to the floor, all toward `+Z`.
   *
   * The origin is on the floor under the trunk's axis, `+Y` up, the arms and the
   * leg reaching toward `+Z`, the side the trainee stands on. Its affordances are
   * the surfaces a strike lands on: `trunk`, the trunk's face between the upper
   * and middle arms; `leftArm` and `rightArm`, the upper arms' ends, `armMiddle`
   * the middle arm's, and `leg`, the leg's knee where it bends down. The upright
   * trunk faces forward and the arm contacts lie on the top rims. The shoulder
   * height and limb placement come from the mounted specimen. A `mount` carries the
   * trunk on two slats between two posts; without one, what carries it is the
   * scene's to show.
   *
   * Use `detail: "high"` for turned arms, a trunk with eased ends and planed slats and posts.
   *
   * @param params Measurements and source for one apparatus.
   * @param seed Selects any unspecified catalogue or regulation dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWoodenDummy.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWoodenDummy.Affordance,
    AutoMovieArchetypeWoodenDummy.Dimension
  > {
    const { detail, ...dummy } = params;
    return dressModel(
      createWoodenDummyArchetype(dummy, seed),
      detail,
      TRAINING_DRESSES.woodenDummy,
    );
  }

  /**
   * The affordance ids:
   *
   * - `trunk`: the trunk's face between the upper and middle arms, along `+Z`.
   * - `leftArm`, `rightArm`: the top of each upper arm near its end.
   * - `armMiddle`: the top of the middle arm near its end.
   * - `leg`: the leg's knee, facing up and forward.
   * - `armLeftSway` and its like: an arm turning toward `+X` about its root, or
   *   toward `-X` by a negative travel, when the arms have play.
   * - `trunkGive`: the trunk with its arms and leg going back toward `-Z` on slats
   *   that give.
   * - `armLeftLift` and its like: the same arm turning up, or down.
   */
  export type Affordance =
    | "trunk"
    | "leftArm"
    | "rightArm"
    | "armMiddle"
    | "leg"
    | "trunkGive"
    | `${"armLeft" | "armRight" | "armMiddle"}${"Sway" | "Lift"}`;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the trunk's.
   * - `diameter`: the trunk's.
   * - `arm`: how far an arm protrudes from the trunk.
   * - `leg`: how far the leg reaches forward of the trunk.
   * - `shoulder`: the upper arms' height above the floor.
   * - `upperDrop`, `lowerDrop`: the middle arm below the upper pair, and the leg
   *   below the middle arm.
   * - `root`, `tip`: an upper arm's root and tip beside the trunk's middle.
   * - `kneeReach`: the leg's knee ahead of the trunk.
   * - `below`: how far the trunk reaches below the leg's axis.
   * - `mountSpan`, `mountUpper`, `mountLower`, `slat`, `slatDepth`, `post`: the
   *   mount's, as `IMount` names them.
   * - `give`: how far the slats let the trunk go back at most, as `IMount` names it.
   * - `play`: an arm's turn in its root to either side, degrees.
   * - `mass`: everything's, the mount's too, kilograms.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "arm"
    | "leg"
    | "shoulder"
    | "upperDrop" | "lowerDrop" | "armRadius" | "legRadius" | "root" | "tip" | "kneeReach" | "below" | "mass"
    | "mountSpan" | "mountUpper" | "mountLower" | "slat" | "slatDepth" | "post" | "give" | "play";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WOODEN_DUMMY_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `wood`: the trunk, the arms, the leg and the slats.
   * - `posts`: the two posts that the slats stand on.
   */
  export type Colored = "posts" | "wood";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.woodenDummy;

  /** Measurements of the installed apparatus. */
  export interface IParams
    extends Record<
      Exclude<Dimension, "below" | "mountSpan" | "mountUpper" | "mountLower" | "slat" | "slatDepth" | "post" | "give" | "play">, number
    >, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** How far the trunk reaches below the leg's axis, metres; the leg's radius when absent. */
    below?: number;

    /** What carries the trunk; not shown when absent. */
    mount?: IMount;

    /** How far each arm turns in its root to every side, degrees; fast when absent. */
    play?: number;

    /** The model's id, unique in a scene; `woodenDummy` when absent. */
    id?: string;
  }

  /** Two slats through the trunk on two floor posts, metres. */
  export interface IMount {
    /** Between the middles of the two posts. */
    span: number;

    /** The upper slat's middle above the floor. */
    upper: number;

    /** The lower slat's middle above the floor. */
    lower: number;

    /** A slat's height. */
    slat: number;

    /** A slat's thickness, front to back. */
    slatDepth: number;

    /** Side of a square post. */
    post: number;

    /** How far the slats let the struck trunk go back at most; stiff when absent. */
    give?: number;
  }

  /** The band of each free dimension. */
  export const BANDS = {} as const;

  /** Reference measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    height: 1.45,
    diameter: 0.21,
    shoulder: 1.3,
    arm: 0.3,
    leg: 0.635,
    mass: 35,
    upperDrop: 0.24,
    lowerDrop: 0.33,
    armRadius: 0.025,
    legRadius: 0.035,
    root: 0.06,
    tip: 0.12,
    kneeReach: 0.28,
    mount: {
      span: 1.1,
      upper: 1.75,
      lower: 0.9,
      slat: 0.06,
      slatDepth: 0.03,
      post: 0.09,
    },
    play: 3,
  } as const;

  /** A Wing Chun wooden dummy as one part, metres, degrees and kilograms. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly arm?: PartMeasure;
    readonly leg?: PartMeasure;
    readonly shoulder?: PartMeasure;
    readonly upperDrop?: PartMeasure;
    readonly lowerDrop?: PartMeasure;
    readonly armRadius?: PartMeasure;
    readonly legRadius?: PartMeasure;
    readonly root?: PartMeasure;
    readonly tip?: PartMeasure;
    readonly kneeReach?: PartMeasure;
    readonly below?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly play?: PartMeasure;
    readonly mount?: Readonly<{
      readonly span: PartMeasure;
      readonly upper: PartMeasure;
      readonly lower: PartMeasure;
      readonly slat: PartMeasure;
      readonly slatDepth: PartMeasure;
      readonly post: PartMeasure;
      readonly give?: PartMeasure;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a Wing Chun wooden dummy as one part standing on the floor with limbs toward `+Z`.
   *
   * Exposes `trunk`, `leftArm`, `rightArm`, `armMiddle`, `leg`, plus optional `trunkGive`
   * and arm mortise play hinges.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWoodenDummyPart(params);
  }
}
