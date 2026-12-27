import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { VIOLIN_BOW_COLORS } from "../../internal/stringed-instruments/VIOLIN_BOW_COLORS";
import { VIOLIN_BOW_DRESS } from "../../internal/stringed-instruments/VIOLIN_BOW_DRESS";
import { createViolinBow } from "../../internal/stringed-instruments/createViolinBow";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Constructs the bow of a violin. */
export namespace AutoMovieArchetypeViolinBow {
  /**
   * The affordance ids:
   *
   * - `grip`: the stick beside the frog, where the fingers hold it.
   * - `hairFrog`, `hairTip`: the underside of the hair at either end, facing the
   *   string.
   */
  export type Affordance = "grip" | "hairFrog" | "hairTip";

  /** What is coloured: the stick with its head, the frog and the hair. */
  export type Colored = "stick" | "frog" | "hair";

  /** The colour of each, where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = VIOLIN_BOW_COLORS;

  /** Construction sizes in metres and mass in kilograms. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Unique scene id; defaults to `violin bow`. */
    id?: string;

    /** The stick's radius. */
    radius: number;

    /** Length of the stick, from the frog on, that the fingers may take. */
    grip: number;

    /** The frog's length along the stick. */
    frogWidth: number;

    /** The frog's size across the stick. */
    frogDepth: number;

    /** The head's length and its size across the stick. */
    tipWidth: number;

    /** Thickness of the ribbon of hair. */
    ribbonThickness: number;

    /** Width of the ribbon of hair across the stick. */
    ribbonWidth: number;

    /** Overall length; the catalogue bow's 745 mm when absent. */
    length?: number;

    /** Length of the hair between frog and head; 649 mm when absent. */
    hair?: number;

    /** Height of the head and the frog; 23 mm when absent. */
    head?: number;

    /**
     * How far the stick's middle bends toward the hair at most, metres. The channel
     * `stickSag` says how far it does. Stiff when absent.
     */
    give?: number;

    /** Kilograms; 0.061 when absent. */
    mass?: number;

    /** Colours that differ from {@link COLORS}. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * A bow along +X with its hair below the stick and its frog at the origin's end.
   *
   * @param params Source location, optional scene id and construction sizes.
   * @returns The bow's model declaration.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, never> {
    const { detail, ...bow } = params;
    return dressModel(createViolinBow(bow), detail, VIOLIN_BOW_DRESS);
  }

  /** Reference measurements in metres. */
  export const REFERENCE = {
    radius: 0.004,
    grip: 0.042,
    frogWidth: 0.038,
    frogDepth: 0.013,
    tipWidth: 0.01,
    ribbonThickness: 0.001,
    ribbonWidth: 0.008,
  } as const;
}
