import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { createHobble } from "../../../internal/equine-equipment/createHobble";

/** A fore hobble fitted to one equid's cannons. */
export namespace AutoMovieArchetypeHobble {
  /**
   * A fore hobble: a cuff round each foreleg's cannon and a strap between them.
   *
   * Each cuff is a short ring round the cannon along the leg's axis (`+Y`), the
   * leather outside the cannon. At rest the cuffs' middles stand the strap's
   * length apart along `+X`, the left at `+X`. The strap is a line from the
   * inner side of one cuff to the inner side of the other, so it is drawn tight
   * when the middles stand that length apart and hangs slack when they stand
   * closer. The cuff's width and thickness, the strap's radius and the mass are
   * authored.
   *
   * @param fit The cannon radius, strap length and optional scene id.
   * @returns The fitted hobble or findings about the cannon radius and cuff clearance.
   */
  export function create(
    fit: AutoMovieArchetypeHobble.IFit,
  ): AutoMovieArchetype.IConstruction<
    never,
    AutoMovieArchetypeHobble.Dimension
  >;

  /** Fit a hobble from a separately supplied cannon radius. */
  export function create(
    cannon: number,
    params: AutoMovieArchetypeHobble.IParams,
  ): AutoMovieArchetype.IConstruction<
    never,
    AutoMovieArchetypeHobble.Dimension
  >;

  export function create(
    ...args:
      | [fit: AutoMovieArchetypeHobble.IFit]
      | [cannon: number, params: AutoMovieArchetypeHobble.IParams]
  ): AutoMovieArchetype.IConstruction<
    never,
    AutoMovieArchetypeHobble.Dimension
  > {
    return args.length === 1
      ? createHobble(args[0].cannon, args[0])
      : createHobble(args[0], args[1]);
  }

  /** The measures a hobble is fitted to, metres. */
  export type Dimension = "cannon" | "strap";

  /** One saved fitting, including the equid's cannon radius in metres. */
  export interface IFit extends IParams {
    /** The cannon radius the cuffs close round, in metres. */
    cannon: number;
  }

  /** The strap's length between the cuffs and the model's scene id. */
  export interface IParams {
    /**
     * The most the cuffs' middles stand apart, metres, no less than the two
     * cuffs are wide.
     */
    strap: number;

    /** The model's id, unique in a scene; `hobble` when absent. */
    id?: string;
  }
}
