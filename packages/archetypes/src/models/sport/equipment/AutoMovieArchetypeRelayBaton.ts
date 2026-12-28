import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import{ RELAY_BATON_COLOR } from "../../../internal/sport-implements/RELAY_BATON_COLOR";
import { RELAY_BATON_REFERENCE } from "../../../internal/sport-implements/RELAY_BATON_REFERENCE";
import { RELAY_BATON_UNITS } from "../../../internal/sport-implements/RELAY_BATON_UNITS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createRelayBatonArchetype } from "../../../internal/sport-implements/createRelayBatonArchetype";
import { declareRelayBatonPart } from "../../../internal/sport-parts/declareRelayBatonPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The baton that runners of a relay race hand on. */
export namespace AutoMovieArchetypeRelayBaton {
  /**
   * A relay baton: a smooth hollow tube of round section.
   *
   * It stands on its back end at the origin along `+Y`. `grip` is the tube a hand
   * closes on, along its whole length; `front` and `back` are its two ends, each
   * `+Y` out of the tube: the incoming runner pushes one end into the outgoing
   * runner's palm.
   *
   * Use `detail: "high"` for the rolled ends of the tube.
   *
   * @param params The mass, and any size the author states.
   * @param seed No dimension is drawn; kept for a caller that seeds every model.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeRelayBaton.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRelayBaton.Affordance,
    AutoMovieArchetypeRelayBaton.Dimension
  > {
    const { detail, ...baton } = params;
    return dressModel(
      createRelayBatonArchetype(baton, seed),
      detail,
      SPORT_DRESSES.relayBaton,
    );
  }

  /**
   * The affordance ids:
   *
   * - `grip`: the tube, taken from `-Z` along its whole length.
   * - `front`: the top end, `+Y` out of it.
   * - `back`: the bottom end at the origin, `+Y` down out of it.
   */
  export type Affordance = "grip" | "front" | "back";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: end to end.
   * - `diameter`: across the tube.
   * - `wall`: the tube's thickness.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "diameter" | "wall" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RELAY_BATON_UNITS;

  /** The authored color of a relay baton. */
  export const COLOR: string = RELAY_BATON_COLOR;

  /**
   * The parameters: the mass, and any size stated in place of its reference. The
   * rule asks for 0.28 to 0.30 m of length, 38 to 42 mm across and at least 50 g.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** What it is made of, which the rule leaves open; aluminium when absent. */
    material?: AutoMovieModelMaterial;
    /** Its colour, `#rrggbb`; an authored yellow when absent. */
    color?: string;
    /** The model's id, unique in a scene; `relayBaton` when absent. */
    id?: string;
  }
  /** What a dimension is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...RELAY_BATON_REFERENCE,
    mass: 0.05,
  };

  /** A baton that is one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<"length" | "diameter" | "wall" | "massKg", PartMeasure>>
    > {
    readonly material?: string;

    /** `#rrggbb`; {@link COLOR} when absent. */
    readonly color?: string;

    /** Surface of the tube in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a relay baton as one part that stands with its back end on `base`.
   *
   * `grip` is the tube along its whole length, taken from `-Z`. `front` and `back` are its
   * two ends, each `+Y` out of the tube, and `frontTip` and `backTip` the same two.
   *
   * @param params The sizes; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRelayBatonPart(params);
  }
}
