import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CUTLERY_DRESSES } from "../../../internal/hand-tool-geometry/CUTLERY_DRESSES";
import { FISHING_ROD_COLORS } from "../../../internal/hand-tool-geometry/FISHING_ROD_COLORS";
import type { ILongImplementDrawParams } from "../../../internal/hand-tool-geometry/ILongImplementDrawParams";
import { LONG_IMPLEMENT_DRAW_MODELS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_MODELS";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../../../internal/hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { LongImplementDrawDimension } from "../../../internal/hand-tool-geometry/LongImplementDrawDimension";
import type { LongImplementDrawFigures } from "../../../internal/hand-tool-geometry/LongImplementDrawFigures";
import { createFishingRodArchetype } from "../../../internal/hand-tool-geometry/createFishingRodArchetype";
import { declareFishingRodPart } from "../../../internal/tool-parts/declareFishingRodPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a fishing rod standing on its butt, with a bending blank. */
export namespace AutoMovieArchetypeFishingRod {
  /**
   * Fishing rod standing on its butt, with a lower grip and an axial tip. Its
   * blank bends between the grip and the tip.
   *
   * @param params Location and measured inputs for the selected implement.
   * @param seed Select any omitted catalogue values.
   * @returns The declaration and its named contacts.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeFishingRod.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFishingRod.Affordance,
    LongImplementDrawDimension
  > {
    return dressModel(
      createFishingRodArchetype(params, seed),
      detail,
      CUTLERY_DRESSES.fishingRod,
    );
  }

  /**
   * The affordance ids. The rod stands on its butt along `+Y`:
   *
   * - `grip`: the handle from the butt, `gripLength` long, that one hand holds in a
   *   power grip round the `shaftDiameter`. Its frame sits on the axis at the
   *   grip's middle, with `+X` up the rod and `+Y` toward `-Z`; any turn about
   *   it is the same grasp.
   * - `tip`: the rod's end at its `length`, an unrotated working surface whose
   *   `+Y` runs out along the rod, the point a cast swings. It moves with the
   *   last link of the bending blank.
   */
  export type Affordance = "grip" | "tip";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "length"
    | "mass"
    | "shaftDiameter"
    | "gripLength"
    | "blankDiameter";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LONG_IMPLEMENT_DRAW_UNITS;

  /** The read spinning rods. */
  export type Model = keyof typeof LONG_IMPLEMENT_DRAW_MODELS.fishingRod;

  /** The length and weight of each read rod. */
  export const MODELS: Readonly<Record<Model, LongImplementDrawFigures>> =
    LONG_IMPLEMENT_DRAW_MODELS.fishingRod;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(LONG_IMPLEMENT_DRAW_MODELS.fishingRod),
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `handle`: the handle.
   * - `blank`: the blank.
   */
  export type Colored = "handle" | "blank";

  /** The authored colors of a fishing rod whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FISHING_ROD_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<ILongImplementDrawParams, { kind: "fishingRod" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference handle shaft diameter in metres, for display and for callers
   * without a measured rod handle.
   */
  export const REFERENCE: Readonly<Record<"shaftDiameter", number>> = {
    shaftDiameter: 0.035,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes, bend, handle and mass of a fishing rod. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /**
     * The recorded rod that gives the length and the mass its author leaves out;
     * `NJX702MLFS` when absent.
     */
    readonly model?: Model;

    /** Greatest turn of each of the four links of the blank, degrees; an estimated 30 when absent. */
    readonly bend?: PartMeasure;

    /**
     * A handle in place of its own. Its port `base` meets the foot of the blank with `+Y`
     * down to the butt, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole rod, kilograms. When absent, a recorded rod has its mass of
     * {@link MODELS} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a fishing rod standing on its butt.
   *
   * Its port `base` is at the origin. It has the sites `grip` and `tip`, as
   * {@link Affordance} describes them. The control `bend` turns the first link of the blank,
   * toward `+Z` where positive, and the other links turn as far.
   *
   * @param params What differs from the recorded rod.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFishingRodPart(params, MODELS, REFERENCE);
  }
}
