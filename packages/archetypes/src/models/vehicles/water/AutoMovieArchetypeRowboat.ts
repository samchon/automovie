import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createBoatArchetype } from "../../../internal/watercraft-geometry/createBoatArchetype";
import type { AutoMovieArchetypeBoat } from "./AutoMovieArchetypeBoat";

/** Public operations for Auto Movie Archetype Rowboat. */
export namespace AutoMovieArchetypeRowboat {
  /**
   * Fixed-seat rowboat.
   *
   * The hull floats at its waterline with its bow along +Z. The rowing thwart
   * faces aft. Its two oars sit in horned locks that turn, lift and let the
   * blades feather. The left lock stands higher by `lockStep`, so the handles,
   * which overlap amidships, pass over each other.
   *
   * @param params The scene identity and this hull's accepted dimensions and
   *   catalogue choices.
   * @param seed Resolves omitted settings.
   * @returns The rowboat and its authored contacts, or the independent findings.
   */
  export function create(
    params: AutoMovieArchetypeRowboat.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRowboat.Affordance,
    AutoMovieArchetypeRowboat.Dimension
  > {
    return createBoatArchetype({ ...params, kind: "rowboat" }, seed);
  }

  /**
   * The read rowboat hulls, each picked whole: `thamesSkiff`, a Thames skiff,
   * `whitehallSkiff`, a Whitehall skiff, and `whitehall17`, the Glen-L 17 ft
   * Whitehall.
   */
  export type Model = "thamesSkiff" | "whitehallSkiff" | "whitehall17";

  /**
   * The boats' shared dimensions, documented on
   * `AutoMovieArchetypeBoat.Dimension`. A rowboat has its hull's, its seats' and
   * its oars'.
   */
  export type Dimension = AutoMovieArchetypeBoat.Dimension;

  /**
   * The boats' shared affordance ids, documented on
   * `AutoMovieArchetypeBoat.Affordance`. This producer builds `bow`, `stern`,
   * `floor`, `gunwale`, `thwart0`, `thwart1`, `sternSeat`, and each side's
   * oarlock, oar, feather, handle and blade tip, as `leftOarlock`, `leftOar`,
   * `leftFeather`, `leftHandle` and `leftBladeTip`.
   */
  export type Affordance = AutoMovieArchetypeBoat.Affordance;

  /**
   * The source location, scene id, sizes and this form's catalogue choice. A size
   * the chosen hull publishes is that hull's and reports another.
   */
  export interface IParams extends Omit<
    AutoMovieArchetypeBoat.IParams,
    | "kind"
    | "model"
    | "layup"
    | "thwarts"
    | "endHeight"
    | "seatHeight"
    | "bowSeatAhead"
    | "sternSeatAstern"
    | "thwartRoom"
    | "thwartBelow"
  > {
    /**
     * A model from this form's catalogue, or `specimen` for a hull whose length,
     * beam, depth, draft and mass its author states.
     */
    model?: Model | "specimen";
  }
}
