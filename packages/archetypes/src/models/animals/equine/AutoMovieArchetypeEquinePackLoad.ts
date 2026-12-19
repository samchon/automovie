import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { prepareEquinePackLoadArchetype } from "../../../internal/equine-body-placement/prepareEquinePackLoadArchetype";
import type { AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";

/** Operations and parameter types for loads on a pack saddle. */
export namespace AutoMovieArchetypeEquinePackLoad {
  /**
   * Two side loads hung on a pack saddle's load contacts: a box against each
   * side, its inner face on the pad's outer face at the contact frame.
   *
   * Each `leftLoad` and `rightLoad` contact is a surface frame whose `+Y` faces
   * out of the pad, whose `+X` runs along the back and whose `width` and
   * `depth` give the pad's extent along the back and down the side. A load is a
   * box `length` along the back, `height` down the side and `thickness` out
   * from the pad, its inner face centred on the contact; both sides take the
   * same box, an authored balanced pair. A load longer than the pad along the
   * back or taller than the pad down the side does not sit on it and is
   * refused.
   *
   * @param horse An equid under a pack saddle.
   * @param load The box hung on each side, metres and kilograms.
   * @returns The two load models, or the findings for an equid without
   *   the pack saddle's load contacts or a box that overhangs its pad.
   */
  export function prepare(
    horse: AutoMovieArchetype<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >,
    load: AutoMovieArchetypeEquinePackLoad.ILoad,
  ): AutoMovieArchetype.IAdmission<AutoMovieArchetypeEquinePackLoad.IPrepared> {
    return prepareEquinePackLoadArchetype(horse, load);
  }

  /** The two load contacts of a pack saddle. */
  export type Side = "leftLoad" | "rightLoad";

  /** A side load's box, metres, and its mass, kilograms. */
  export interface ILoad {
    /**
     * The box's length along the horse's back, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The box's height down the horse's side, metres.
     *
     * @exclusiveMinimum 0
     */
    height: number;

    /**
     * The box's thickness out from the pad, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * The load's mass on each side, kilograms.
     *
     * @exclusiveMinimum 0
     */
    mass: number;
  }

  /** The box's dimensions. */
  export type Dimension = "length" | "height" | "thickness";

  /** The two loads' models. */
  export interface IPrepared {
    /**
     * Each side's box model, its inner face's centre at its origin, `+Y` out of
     * the pad.
     */
    models: Readonly<Record<Side, AutoMovieArchetype<"base", Dimension>>>;
  }
}
