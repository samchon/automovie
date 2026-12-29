import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeRunner as Runner } from "../../../templates/AutoMovieArchetypeRunner";
import { declareCartPart } from "../../../internal/part-templates/land/declareCartPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CART_MODELS } from "../../../internal/wheeled-carriages/CART_MODELS";
import { createRickshawArchetype } from "../../../internal/wheeled-carriages/createRickshawArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A rickshaw drawn by a runner. */
export namespace AutoMovieArchetypeRickshaw {
  /**
   * Pedestrian-drawn rickshaw.
   *
   * The seat stands over the axle with a footboard ahead of it. Two shafts
   * reach forward along `+Z` to where the runner holds them. A hood over the seat
   * folds down behind it where the author gives one.
   *
   * @param params The model's id, which read rickshaw, and any free dimension
   *   the author fixes.
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and wheels that roll.
   */
  export function create(
    params: AutoMovieArchetypeRickshaw.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRickshaw.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createRickshawArchetype(params, seed);
  }

  /**
   * The read rickshaws, each picked whole: `edo89210382` and `edo90360001`,
   * Edo-Tokyo Museum objects 89210382 and 90360001, and `powerhouse245268`, the
   * Powerhouse Museum's 245268.
   */
  export type Model = keyof typeof CART_MODELS.figures.rickshaw;

  /**
   * The rickshaw's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "gripHeight"
    | "gripLength"
    | "length"
    | "mass"
    | "seatHeight"
    | "shaftSpacing"
    | "wheelDiameter"
    | "width"
    | "floorBoard"
    | "floorBehind"
    | "seatAhead"
    | "benchDepth"
    | "cushion"
    | "shaftDiameter"
    | "seatWidth"
    | "footRoom"
    | "backHeight"
    | "backDepth"
    | "hoodRoom"
    | AutoMovieArchetypeCart.WheelDimension;

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A rickshaw has `coupling`,
   * `leftGrip`, `rightGrip`, `seat`, `footboard`, `leftSpin` and
   * `rightSpin`, and with a hood `hood` and `hoodFold`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its free dimensions and which rickshaw. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    "detail" | "location" | "measurements" | "id" | "colors" | "spokes" | "hood" | Dimension
  > {
    /**
     * Which read rickshaw, whose own sizes stay, or a `specimen` of the author's
     * `length`, `width` and `wheelDiameter`; drawn from the seed when absent.
     */
    model?: Model | "specimen";
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>(CART_MODELS.figures.rickshaw),
  } as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    mass: 50,
    seatHeight: 0.9,
    gripHeight: 0.82,
    gripLength: 0.12,
    shaftSpacing: 0.55,
    measurements: {
      edo90360001: { wheelDiameter: 1.07 },
      powerhouse245268: { wheelDiameter: 1.08 },
    },
  } as const;

  /** Parameters of a rickshaw's part: its read rickshaw, hood, fittings and stated sizes. */
  export interface IPartParams
    extends Pick<AutoMovieArchetypeCart.PartSizes, Dimension>,
      AutoMovieArchetypeCart.IPartFittings {
    readonly model?: Model | "specimen";
    readonly hood?: AutoMovieArchetypeCart.IHood;
  }

  /** Declare a pedestrian-drawn rickshaw as a part with spoked wheels, shafts and optional folding hood. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCartPart({ ...params, kind: "rickshaw" }, Runner.part);
  }
}
