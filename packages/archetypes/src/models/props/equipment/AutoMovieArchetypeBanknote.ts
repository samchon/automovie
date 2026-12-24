import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { BANKNOTE_COLORS } from "../../../internal/handheld-accessories/BANKNOTE_COLORS";
import type { TabletopStackContact } from "../../../internal/handheld-accessories/TabletopStackContact";
import { createBanknoteArchetype } from "../../../internal/handheld-accessories/createBanknoteArchetype";

/** Declares one banknote, lying flat. */
export namespace AutoMovieArchetypeBanknote {
  /**
   * One banknote lying flat.
   *
   * The note lies in the `XZ` plane, its long side along `X`, its origin the
   * centre of its underside. Notes bundle by the shared tabletop contacts
   * (`TabletopStack`): one note's `base` mounted on the next one's `top`, so a
   * counted note is taken from the top of the bundle.
   *
   * The sizes are those of a United States note unless `fixed` states others.
   * With a measured `sheet` the note is limp and hangs from its `grip`; without
   * one it is a stiff slab.
   *
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypeBanknote.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBanknote.Affordance,
    AutoMovieArchetypeBanknote.Dimension
  > {
    return createBanknoteArchetype(params);
  }

  /**
   * The affordance ids. The note lies flat on its underside at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the note's thickness, its `+Y` up; any turn about
   *   it is the same grasp.
   * - `base`: the underside's centre at the origin, an unrotated socket set down
   *   on a table or on another note's `top`.
   * - `top`: the upper face's centre, one thickness up, an unrotated socket
   *   another note stacks on.
   */
  export type Affordance = TabletopStackContact;

  /** The note's length, width, thickness and mass. */
  export type Dimension = "length" | "width" | "thickness" | "mass";

  /** What of a banknote has a colour of its own. */
  export type Colored = keyof typeof BANKNOTE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = BANKNOTE_COLORS;

  /** The scene id. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `banknote` when absent. */
    id?: string;

    /** Sizes of another note in place of the United States one's. */
    fixed?: Readonly<Partial<INote>>;

    /** The measured bending of the note's paper, its warp along the long side. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The note's size, metres and kilograms. */
  export interface INote {
    /** The note's length along its long side, metres, as measured. */
    length: number;

    /** The note's width across its short side, metres, as measured. */
    width: number;

    /** The paper's thickness, metres. */
    thickness: number;

    /** The note's mass, kilograms. */
    mass: number;
  }
}
