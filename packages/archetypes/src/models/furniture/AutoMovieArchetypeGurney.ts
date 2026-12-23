import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createGurneyArchetype } from "../../internal/bed-geometry/createGurneyArchetype";
import { type AutoMovieArchetypeBed } from "./AutoMovieArchetypeBed";

/** Constructs a caster stretcher with a mattress and long-edge seat frames. */
export namespace AutoMovieArchetypeGurney {
  /**
   * Build a stretcher with four casters, a litter and a mattress.
   *
   * @param params Optional ID and fixed values in the stretcher bands. The ID
   *   defaults to `bed`.
   * @param seed Numeric seed for omitted dimensions. Without it an omitted
   *   dimension is refused.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeGurney.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGurney.Affordance,
    AutoMovieArchetypeBed.Dimension
  > {
    return createGurneyArchetype(params, seed);
  }

  /**
   * Patient and base footprint, litter height and mattress thickness in metres,
   * plus empty stretcher mass in kilograms.
   */
  export type Dimension =
    | "length"
    | "litter"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "thickness"
    | "width";

  /**
   * The affordance ids. The stretcher's head is toward `-Z`:
   *
   * - `surface`: the mattress's top, the `litter` height plus the mattress
   *   `thickness` above the floor, an unrotated surface frame at its centre,
   *   `width` along `X` by `length` along `Z`, where a patient lies.
   * - `leftSide`, `rightSide`: the mattress's long edges on `+X` and `-X`, seats
   *   facing outward where a patient sits on the edge. Each frame sits at the
   *   edge's middle with `+Y` up; the seat runs the `length` and reaches half
   *   the `width` in.
   *
   * It has no lift grips: it stands on casters and is rolled. Its model has
   * neither siderails nor a push handle, so a hand moves it at the edge at
   * `leftSide` or `rightSide`.
   */
  export type Affordance = "leftSide" | "rightSide" | "surface";

  /**
   * Optional ID and fixed stretcher band dimensions, including litter height
   * and empty body mass.
   */
  export type IParams = Pick<
    AutoMovieArchetypeBed.IParams,
    | "location"
    | "id"
    | "width"
    | "length"
    | "overallLength"
    | "overallWidth"
    | "litter"
    | "thickness"
    | "mass"
  >;
}
