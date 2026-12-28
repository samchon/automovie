import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareDeckPart } from "../../../internal/part-templates/water/declareDeckPart";
import { DECK_DRESS } from "../../../internal/vehicle-detail/DECK_DRESS";
import { DECK_COLORS } from "../../../internal/vehicle-structures/DECK_COLORS";
import { DECK_GUARD } from "../../../internal/vehicle-structures/DECK_GUARD";
import { DECK_RULES } from "../../../internal/vehicle-structures/DECK_RULES";
import { DECK_UNITS } from "../../../internal/vehicle-structures/DECK_UNITS";
import { createDeckArchetype } from "../../../internal/vehicle-structures/createDeckArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/** Declares a stretch of a ship's open deck between its guardrails. */
export namespace AutoMovieArchetypeDeck {
  /**
   * A stretch of a ship's flush weather deck between its two sides, with
   * guardrails along each side: those of ISO 5480, or a specimen's of any size.
   *
   * @param params Source location, deck length, beam, plate thickness and any
   *   guardrail dimension that differs from {@link GUARD}.
   * @param seed Unused, since every size is stated or stands in {@link GUARD}.
   * @returns The deck model declaration.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeDeck.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDeck.Affordance,
    AutoMovieArchetypeDeck.Dimension
  > {
    return dressModel(createDeckArchetype(params, seed), detail, DECK_DRESS);
  }

  /**
   * The affordance ids: `top`, the walking surface between the stanchions;
   * `leftRail`, `rightRail`, the toprails along the `+X` and `-X` sides.
   */
  export type Affordance = "top" | "leftRail" | "rightRail";

  /** The guardrail's dimensions, metres. */
  export type DrawnDimension =
    | "height"
    | "toprail"
    | "wall"
    | "rail"
    | "lowest"
    | "opening"
    | "spacing"
    | "breadth"
    | "thickness";

  /**
   * All deck dimensions: site `length`, `beam` and `plate` thickness, derived
   * `minBeam`, the guardrail's dimensions and steel `mass`.
   */
  export type Dimension =
    | DrawnDimension
    | "length"
    | "beam"
    | "plate"
    | "minBeam"
    | "mass";

  /** Each dimension's unit, which its band or limit shares. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DECK_UNITS;

  /** Source location, deck length, beam, plate thickness and optional overrides. */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "minBeam" | "mass">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Stretch length fore and aft, metres. */
    length: number;

    /** Deck breadth between ship sides, metres. */
    beam: number;

    /** Deck plate thickness under the walking surface, metres. */
    plate: number;

    /** The model's id, unique in a scene; `deck` when absent. */
    id?: string;

    /**
     * What the guardrails answer to: ISO 5480, whose limits are then checked, or
     * nothing, as those of an old or small ship; the standard when absent.
     */
    guard?: "iso5480" | "specimen";

    /** Paints that differ from {@link COLORS}. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What is painted: the plate, and the guardrails with their stanchions. */
  export type Colored = "plate" | "guard";

  /** The paint of each, where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DECK_COLORS;

  /**
   * A Liberty ship's whole deck (ASME EC2-S-C1, 441 ft 6 in by 57 ft) paired
   * with an estimated plate thickness of 20 mm.
   */
  export const REFERENCE: Readonly<Pick<IParams, "length" | "beam" | "plate">> = {
    length:
      441 * AutoMovieArchetypeUnits.FOOT + 6 * AutoMovieArchetypeUnits.INCH,
    beam: 57 * AutoMovieArchetypeUnits.FOOT,
    plate: 0.02,
  };

  /** The guardrail where the author states none, at the limits of ISO 5480. */
  export const GUARD: Readonly<Record<DrawnDimension, number>> = DECK_GUARD;

  /** What ISO 5480 allows of each dimension of a guardrail. */
  export const RULES: Readonly<
    Record<DrawnDimension, IAutoMovieModelLimit<Dimension>>
  > = DECK_RULES;

  /**
   * The sizes that differ from {@link REFERENCE} and {@link GUARD}, metres. The numbers of
   * stanchions and of rails follow from the length and from the guardrail's sizes, so those are
   * plain numbers.
   */
  export interface IPartParams extends Readonly<Partial<Record<DrawnDimension, number>>> {
    readonly length?: number;
    readonly beam?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly plate?: IAutoMovieModelDeclaration.IBind<number, string>;

    /**
     * What the guardrails answer to: ISO 5480, outside whose {@link RULES} a stated size is an
     * error, or nothing. Absent, the standard.
     */
    readonly guard?: "iso5480" | "specimen";

    /** High-detail forms in the frames of their solids, by `body-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** The deck of {@link create} as a part, whose port `base` is the middle of its walking surface. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDeckPart(params);
  }
}
