import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareCartPart } from "../../../internal/part-templates/land/declareCartPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CART_MODELS } from "../../../internal/wheeled-carriages/CART_MODELS";
import { createChariotArchetype } from "../../../internal/wheeled-carriages/createChariotArchetype";
import type { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

/** A pair's chariot, after the six from the tomb of Tutankhamun. */
export namespace AutoMovieArchetypeChariot {
  /**
   * Two-wheeled standing chariot.
   *
   * The pole rises along `+Z` from the axle to the yoke at the animals' withers.
   * The crew stands on the floor behind a siding round its front.
   *
   * @param params The model's id, one of the animals or the height of the pole's
   *   end, which read chariot, and any free dimension the author fixes.
   * @param seed Required when a catalogue choice or range remains open.
   * @returns A declaration with contact sites and wheels that roll.
   */
  export function create(
    params: AutoMovieArchetypeChariot.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChariot.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    return createChariotArchetype(params, seed);
  }

  /**
   * The chariot's dimensions, metres and the mass in kilograms, each as
   * `AutoMovieArchetypeCart.Dimension` documents it.
   */
  export type Dimension =
    | "floorDepth"
    | "floorWidth"
    | "mass"
    | "poleLength"
    | "railHeight"
    | "track"
    | "wheelDiameter"
    | "tongueHeight"
    | "floorBoard"
    | "siding"
    | "railDiameter"
    | "poleDiameter"
    | AutoMovieArchetypeCart.WheelDimension;

  /**
   * The carts' shared affordance ids, documented on
   * `AutoMovieArchetypeCart.Affordance`. A chariot has `coupling`, `inside`,
   * `edge`, `leftSpin` and `rightSpin`.
   */
  export type Affordance = AutoMovieArchetypeCart.Affordance;

  /** The model's id, its animal, its free dimensions and which chariot. */
  export interface IParams extends Pick<
    AutoMovieArchetypeCart.IParams,
    | "detail"
    | "location"
    | "animal"
    | "id"
    | "colors"
    | "spokes"
    | Dimension
  > {
    /**
     * Which read chariot, by Carter's object number, whose own sizes stay, or a
     * `specimen`, whose author states them all; drawn from the seed when absent.
     */
    model?: keyof typeof CART_MODELS.figures.chariot | "specimen";
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf(CART_MODELS.figures.chariot),
  } as const;

  /** Reference draught animal measurements in metres. */
  export const REFERENCE = {
    animal: {
      affordances: [
        { id: "withers", frame: { translation: { x: 0, y: 1.6, z: 0 } } },
        { id: "buttock", frame: { translation: { x: 0, y: 1.05, z: -1.72 } } },
        {
          id: "leftTug",
          frame: { translation: { x: 0.24, y: 1.12, z: -0.45 } },
        },
        {
          id: "leftTerret",
          frame: { translation: { x: 0.08, y: 1.54, z: -0.45 } },
        },
        {
          id: "leftDraft",
          frame: { translation: { x: 0.2, y: 1.016, z: 0.05 } },
        },
      ],
      dimensions: { withersHeight: 1.6 },
    },
  } as const;

  /** Parameters of a chariot's part: its read chariot, animal, fittings and stated sizes. */
  export interface IPartParams
    extends Pick<AutoMovieArchetypeCart.PartSizes, Dimension>,
      AutoMovieArchetypeCart.IPartFittings {
    readonly model?: keyof typeof CART_MODELS.figures.chariot | "specimen";
    readonly animal?: AutoMovieArchetypeCart.IAnimal;
  }

  /** Declare a two-wheeled chariot as a part with spoked rolling wheels and rising pole. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCartPart({ ...params, kind: "chariot" });
  }
}
