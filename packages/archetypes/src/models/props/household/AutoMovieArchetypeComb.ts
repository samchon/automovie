import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { COMB_COLORS } from "../../../internal/handheld-accessories/COMB_COLORS";
import { createCombArchetype } from "../../../internal/handheld-accessories/createCombArchetype";
import type { AutoMovieArchetypeCareItem } from "../equipment/AutoMovieArchetypeCareItem";

/**
 * Constructs a pocket comb with a sideways spine grip and downward working
 * edge.
 */
export namespace AutoMovieArchetypeComb {
  /**
   * Build a pocket comb with its length along model `+Z`.
   *
   * The teeth hang below the spine, one at each end and between them as many as
   * leave at least `toothGap` open. The grip faces `+X` and the teeth's `face`
   * points down along `-Y`. A tooth size that is not stated takes its share of
   * the width or the thickness.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeComb.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeComb.Affordance,
    AutoMovieArchetypeCareItem.Dimension
  > {
    return createCombArchetype(params, seed);
  }

  /** Lateral `grip` along the spine and downward `face` along the teeth. */
  export type Affordance = "face" | "grip";

  /**
   * Metre-valued length along Z, height as `width` and thickness along X, and
   * of a tooth its `toothHeight`, `toothWidth` along Z, least `toothGap` to the
   * next one and `toothThickness`. Mass is in kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "thickness"
    | "toothHeight"
    | "toothWidth"
    | "toothGap"
    | "toothThickness"
    | "mass";
  /** What of a comb has a colour of its own. */
  export type Colored = keyof typeof COMB_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = COMB_COLORS;

  /** Measured inputs for the selected specimen. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    width: number;
    thickness: number;
    mass: number;
    toothHeight?: number;
    toothWidth?: number;
    toothGap?: number;
    toothThickness?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }
}
