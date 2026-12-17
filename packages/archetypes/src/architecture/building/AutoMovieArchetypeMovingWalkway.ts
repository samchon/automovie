import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { MOVING_WALKWAY_BANDS } from "../../internal/passenger-conveyance/MOVING_WALKWAY_BANDS";
import { MOVING_WALKWAY_RAIL_OFFSET } from "../../internal/passenger-conveyance/MOVING_WALKWAY_RAIL_OFFSET";
import { MOVING_WALKWAY_UNITS } from "../../internal/passenger-conveyance/MOVING_WALKWAY_UNITS";
import { beltMovingWalkwayArchetype } from "../../internal/passenger-conveyance/beltMovingWalkwayArchetype";
import { createMovingWalkwayArchetype } from "../../internal/passenger-conveyance/createMovingWalkwayArchetype";

/**
 * Creates a deterministic moving walkway fixture and exposes its construction
 * parameters.
 */
export namespace AutoMovieArchetypeMovingWalkway {
  /**
   * A horizontal moving walkway (autowalk): a level pallet band between two
   * combs, flush with the landings at `y = 0`.
   *
   * The entry comb lies across `x` at `z = 0` and the band runs toward `+Z` to
   * the exit comb at `z = length`. The model draws the fixed structure: the
   * landing plates, the band's coarse top surface and the two handrails. The
   * pallet band that moves along `Z` is a separate rigid model,
   * `AutoMovieArchetypeMovingWalkway.belt`.
   *
   * @param params Fixed dimensions.
   * @param seed The seed for any unfixed dimension.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeMovingWalkway.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeMovingWalkway.Affordance,
    AutoMovieArchetypeMovingWalkway.Dimension
  > {
    return createMovingWalkwayArchetype(params, seed);
  }

  /* The walkway's dimensions and its moving pallet band. */
  /**
   * The affordance ids. The band runs from the entry comb at `Z = 0` to the
   * exit comb at `Z = length`, all flush at `y = 0`, and every surface is an
   * unrotated frame with `+Y` up, the band's `width` across:
   *
   * - `entryLanding`: the fixed plate before the entry comb, 1 m deep along `-Z`,
   *   where a rider waits and steps on.
   * - `exitLanding`: the fixed plate past the exit comb, 1 m deep along `+Z`,
   *   where a rider steps off.
   * - `band`: the pallet band's top between the combs at its middle, the band's
   *   `length` deep, where a rider stands or walks while carried.
   * - `leftHandrail`, `rightHandrail`: the handrails on `+X` and `-X`, 0.1 m
   *   (`RAIL_OFFSET`) outside the band's edges at the `handrail` height. Each
   *   is a handle the band's `length` long that a hand grips in a power grip
   *   round its 80 mm, framed at the middle with `+Y` up and `+X` along `+Z`;
   *   any turn about it is the same grasp.
   */
  export type Affordance =
    | "entryLanding"
    | "exitLanding"
    | "band"
    | "leftHandrail"
    | "rightHandrail";

  /**
   * Length and pallet width and handrail height in metres, and mass in
   * kilograms.
   */
  export type Dimension = "length" | "width" | "handrail" | "mass";

  /** The moving band's width and length in metres and mass in kilograms. */
  export type BeltDimension = "width" | "length" | "mass";

  /** The dimensions the author fixes inside their bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The scene's model identifier, `movingWalkway` when omitted. */
    id?: string;
  }

  /**
   * Lateral distance from the pallet edge to each handrail centre, metres
   * (provisional construction estimate).
   */
  export const RAIL_OFFSET: number = MOVING_WALKWAY_RAIL_OFFSET;

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = MOVING_WALKWAY_UNITS;

  /** The dimensions' bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> =
    MOVING_WALKWAY_BANDS;

  /**
   * The moving pallet band as its own rigid model, the size of the walkway's
   * band, whose `band` surface lies at the same local point as the walkway's,
   * so at rest the two coincide.
   *
   * @param walkway The walkway whose band this is.
   * @returns The band model.
   */
  export function belt(
    walkway: Pick<AutoMovieArchetype<Affordance, Dimension>, "dimensions">,
  ): AutoMovieArchetype<"band", BeltDimension> {
    return beltMovingWalkwayArchetype(walkway);
  }
}
