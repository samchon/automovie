import type {
  AutoMovieModelJointKind,
  IAutoMovieAffordance,
  IAutoMovieAffordanceArticulation,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { ARTICULATION_KINDS } from "../internal/affordance-admission/ARTICULATION_KINDS";
import { articulationLeader } from "../internal/affordance-admission/articulationLeader";
import { articulationTravel } from "../internal/affordance-admission/articulationTravel";
import { prepareArticulationInput } from "../internal/affordance-admission/prepareArticulationInput";
import { prepareArticulationInputs } from "../internal/affordance-admission/prepareArticulationInputs";
import { surfaceCarrier as surfaceCarrierImplementation } from "../internal/affordance-admission/surfaceCarrier";

/**
 * Coordinates of coupled articulations: one independent degree of freedom,
 * reversible authored inputs and the actual travel of a requested joint.
 */
export namespace AutoMovieGeometryAffordanceArticulation {
  /**
   * The kinds whose travel moves parts and carried affordances.
   *
   * @returns A fresh list of the kinds.
   */
  export function kinds(): AutoMovieModelJointKind[] {
    return [...ARTICULATION_KINDS];
  }

  /**
   * Find the rigid model part that carries an articulated surface.
   *
   * The surface must name an articulation in its own model. Use its
   * `materialPart` when provided, otherwise use the articulation's sole driven
   * part. The selected part must be undeformed and driven by that
   * articulation.
   *
   * @param surface The model-local surface that declares `rides`.
   * @param affordances The model's affordances.
   * @param parts The model's parts with their authored local transforms.
   * @returns The single carrier, or undefined for a missing or ambiguous one.
   */
  export function surfaceCarrier(
    surface: IAutoMovieAffordance,
    affordances: readonly IAutoMovieAffordance[] | null | undefined,
    parts: readonly IAutoMovieModelPart[] | undefined,
  ): IAutoMovieModelPart | undefined {
    return surfaceCarrierImplementation(surface, affordances, parts);
  }

  /**
   * The independent articulation upstream of a coordinate, or null for an
   * unknown, non-articulating or cyclic chain. Reversibility concerns input
   * permission, not which degree of freedom a writer addresses.
   */
  export function leader(
    affordances: readonly IAutoMovieAffordance[],
    id: string,
  ): string | null {
    return articulationLeader(affordances, id);
  }

  /**
   * Admit one authored input and resolve it through explicitly reversible
   * couplings to its independent leader, checking every joint's legal range.
   * Input records remain unchanged; a caller admitting a whole authored state
   * must also refuse duplicate independent inputs.
   */
  export function prepareInput(
    affordances: readonly IAutoMovieAffordance[],
    id: string,
  ): (value: number) => IAutoMovieAffordanceArticulation.IInput {
    return prepareArticulationInput(affordances, id);
  }

  /** Stage the authored inputs of a fixed model for independent state reads. */
  export function prepareInputs(
    byId: ReadonlyMap<string, IAutoMovieAffordance>,
  ): (id: string, value: number) => IAutoMovieAffordanceArticulation.IInput {
    return prepareArticulationInputs(byId);
  }

  /**
   * A joint's actual travel from a state containing at most one authored input
   * per independent degree of freedom; a degree without an input starts at its
   * leader's zero. Null means the joint, its relevant input or its chain is
   * invalid or duplicated.
   */
  export function travel(
    affordances: readonly IAutoMovieAffordance[],
    state: Readonly<Record<string, number>>,
    id: string,
  ): number | null {
    return articulationTravel(affordances, state, id);
  }
}
