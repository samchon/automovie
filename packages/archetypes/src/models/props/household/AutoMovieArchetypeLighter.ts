import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { LIGHTER_BUILD } from "../../../internal/handheld-accessories/LIGHTER_BUILD";
import { LIGHTER_COLORS } from "../../../internal/handheld-accessories/LIGHTER_COLORS";
import { SMOKING_PROP_DRAW_MODELS } from "../../../internal/handheld-accessories/SMOKING_PROP_DRAW_MODELS";
import { SMOKING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/SMOKING_PROP_DRAW_UNITS";
import type { SmokingPropDrawDimension } from "../../../internal/handheld-accessories/SmokingPropDrawDimension";
import type { SmokingPropDrawFigures } from "../../../internal/handheld-accessories/SmokingPropDrawFigures";
import type { SmokingPropDrawModel } from "../../../internal/handheld-accessories/SmokingPropDrawModel";
import { createLighterArchetype } from "../../../internal/handheld-accessories/createLighterArchetype";
import { declareLighterPart } from "../../../internal/household-parts/declareLighterPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a pocket lighter with its wheel and button. */
export namespace AutoMovieArchetypeLighter {
  /**
   * Digital pocket lighter with a grip, wheel, button and effect locator.
   *
   * @param params Source location, optional scene ID and BIC model or own sizes.
   * @param seed The seed that draws the BIC model when omitted.
   * @returns The lighter declaration.
   */
  export function create(
    params: AutoMovieArchetypeLighter.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLighter.Affordance,
    SmokingPropDrawDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createLighterArchetype(physical, seed),
      detail,
      FITTING_DETAILS.lighter,
    );
  }

  /* The authorable settings, contacts and dimensions of {@link AutoMovieArchetypeLighter}. */
  /**
   * The affordance ids. The lighter stands upright on its base, its height up
   * `+Y`, its width along `X` and its thickness along `Z`:
   *
   * - `grip`: the body below the spark wheel, a handle the hand closes round in a
   *   power grip across the body's thickness, the body's height long. Its frame
   *   sits at the body's centre with `+X` up and `+Y` toward `-Z`; the grasp
   *   exists at one turn only.
   * - `wheel`: the spark wheel across the top, a knob the thumb rolls through
   *   `strike` about its `+Y` axis along `X`.
   * - `valve`: the gas button on top of the body toward `-Z`, behind the wheel,
   *   unrotated, which the thumb presses `buttonTravel` down. `valvePad` is its
   *   upper face, which goes down with it.
   * - `flame`: the point `flameHeight` above the top, toward `+Z`, where the flame
   *   stands, an unrotated socket whose `+Y` runs up out of the lighter.
   */
  export type Affordance = "flame" | "grip" | "valve" | "valvePad" | "wheel";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "buttonDepth"
    | "buttonHeight"
    | "buttonTravel"
    | "diameter"
    | "flameHeight"
    | "length"
    | "mass"
    | "wheelDiameter"
    | "wheelWidth"
    | "width";

  /** What stands on the lighter's top, in shares of its thickness unless stated. */
  export interface IBuild {
    /** The wheel's axle ahead of the middle, toward `+Z`. */
    wheel: number;

    /** The flame ahead of the middle, likewise. */
    flame: number;

    /** The button's width, as a share of the lighter's. */
    button: number;

    /** The degrees one stroke of the thumb turns the wheel. */
    strike: number;
  }

  /** The build of a lighter that states nothing else. */
  export const BUILD: Readonly<IBuild> = LIGHTER_BUILD;

  /** What of a lighter has a colour of its own. */
  export type Colored = keyof typeof LIGHTER_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = LIGHTER_COLORS;

  /**
   * Parameters accepted by the lighter producer. An author's own lighter is a
   * `specimen` and states `length`, `width`, `diameter` and `mass`; the other
   * sizes may be stated on any lighter.
   */
  export interface IParams
    extends Partial<Record<Dimension, number>>, AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `smoking` when absent. */
    id?: string;
    /**
     * BIC lighter model, or `specimen`. Absent, the seed draws a BIC model, or the
     * specimen where the author states all four of its sizes.
     */
    model?: SmokingPropDrawModel;

    /** What differs from {@link BUILD}. */
    build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    buttonDepth: SMOKING_PROP_DRAW_UNITS.buttonDepth,
    buttonHeight: SMOKING_PROP_DRAW_UNITS.buttonHeight,
    buttonTravel: SMOKING_PROP_DRAW_UNITS.buttonTravel,
    diameter: SMOKING_PROP_DRAW_UNITS.diameter,
    flameHeight: SMOKING_PROP_DRAW_UNITS.flameHeight,
    length: SMOKING_PROP_DRAW_UNITS.length,
    mass: SMOKING_PROP_DRAW_UNITS.mass,
    wheelDiameter: SMOKING_PROP_DRAW_UNITS.wheelDiameter,
    wheelWidth: SMOKING_PROP_DRAW_UNITS.wheelWidth,
    width: SMOKING_PROP_DRAW_UNITS.width,
  };

  /** The BIC lighter models with their read figures. */
  export const MODELS: Readonly<
    Record<Exclude<SmokingPropDrawModel, "specimen">, SmokingPropDrawFigures>
  > = SMOKING_PROP_DRAW_MODELS.lighter;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Exclude<SmokingPropDrawModel, "specimen">>({
      J26: true,
      J25: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, build, sizes and mass of a lighter. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Which of {@link MODELS} it is; `J26` when absent. */
    readonly model?: keyof typeof MODELS;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, one of {@link MODELS} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /**
   * Declare a pocket lighter upright on the origin, its thickness along `Z`.
   *
   * `wheel` turns through one strike of the thumb over the top toward `+Z`, and `valve`
   * presses the button behind it down with its `valvePad`. The `grip` is the body, and
   * `flame` the place of the flame above the lighter.
   *
   * @param params The model and what differs from its sizes and build.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLighterPart(params, MODELS, BUILD);
  }
}
