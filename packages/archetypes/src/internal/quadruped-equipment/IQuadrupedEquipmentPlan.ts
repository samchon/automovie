import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/AutoMovieArchetypeQuadrupedEquipment";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";

/**
 * Call-local geometry and contact plan for the two authored animal assemblies.
 *
 * Additional body spheres are copied once; each recorded solid must retain its
 * requested nonnegative clearance from those producer solids.
 */
export interface IQuadrupedEquipmentPlan {
  /**
   * Find a connected pack bridge's upper support plane from body solids.
   *
   * @param minimum Positive finite lower height from the ordinary trunk
   *   envelope, metres.
   * @param halfSpan Positive finite bridge half-length along X, metres.
   * @param z Finite fore-aft bridge plane in the neutral model, metres.
   * @param radius Positive finite bridge cylinder radius, metres.
   * @param clearance Finite nonnegative separation from additional spheres,
   *   metres.
   * @returns The admitted lower height or a conservative upper sphere support
   *   height, metres.
   * @throws {AutoMovieArchetypeRefusal} For invalid inputs.
   */
  bridgeHeight(
    minimum: number,
    halfSpan: number,
    z: number,
    radius: number,
    clearance: number,
  ): number;

  /** Append the fully admitted fixed plan to the genuine animal builder. */
  emit(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeQuadrupedEquipment.Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >,
  ): void;

  /**
   * Record a real nonzero cylindrical bar between finite metre endpoints.
   *
   * @param id Emitted bar identity, also used by refusal facts.
   * @param radius Positive finite cylinder radius, metres.
   * @param from First finite endpoint in the neutral model frame, metres.
   * @param to Second finite endpoint, distinct from the first, metres.
   * @param color Optical display color without material-physics implications.
   * @param clearance Finite nonnegative separation from each additional body
   *   sphere, metres; defaults to zero, allowing exact contact.
   * @throws {AutoMovieArchetypeRefusal} For invalid geometry/clearance or
   *   insufficient sphere separation.
   */
  rod(
    id: string,
    radius: number,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
    color: string,
    clearance?: number,
  ): void;

  /**
   * Record one side pad after its authored positive dimensions passed assembly
   * admission.
   *
   * @param id Emitted pad identity, also used by refusal facts.
   * @param size Full axis-aligned box lengths in metres; assembly admission
   *   supplies positive lengths.
   * @param at Finite box centre in the neutral model frame, metres.
   * @param color Optical display color without material-physics implications.
   * @param clearance Finite nonnegative additional-sphere separation, metres;
   *   defaults to zero, allowing exact contact.
   * @throws {AutoMovieArchetypeRefusal} For invalid clearance or insufficient
   *   sphere separation.
   */
  box(
    id: string,
    size: IAutoMovieVector3,
    at: IAutoMovieVector3,
    color: string,
    clearance?: number,
  ): void;

  /**
   * Plan the three real U bars and their +Y inner bearing contact from admitted
   * dimensions.
   *
   * @param name Prefix of the three emitted bar identities.
   * @param id The real bearing contact identity.
   * @param base Lower bar axis midpoint in the neutral model frame, metres.
   * @param hook Already admitted positive bar radius, opening and depth,
   *   metres.
   * @param color Optical display color for all three bars.
   * @param clearance Finite nonnegative additional-sphere separation for every
   *   bar, metres; defaults to zero.
   * @throws {AutoMovieArchetypeRefusal} For invalid derived bar geometry or
   *   insufficient sphere separation; no builder has been mutated.
   */
  hook(
    name: string,
    id: AutoMovieArchetypeQuadrupedEquipment.Affordance,
    base: IAutoMovieVector3,
    hook: AutoMovieArchetypeQuadrupedEquipment.IHook,
    color: string,
    clearance?: number,
  ): void;

  /** Admit all three authored U dimensions before planning either assembly. */
  admitHook(name: string, hook: AutoMovieArchetypeQuadrupedEquipment.IHook): void;

  /** Check independent fields before the assembly uses them. */
  admitFields(check: () => void): boolean;

  /** Admit strictly positive metres without reporting zero as feasible. */
  positive(axis: string, value: number): void;

  /** Admit nonnegative clearance, including exact contact at zero. */
  nonnegative(axis: string, value: number): void;

  /** Admit an already positive occupied length at its inclusive fit limit. */
  atMost(axis: string, value: number, maximum: number): void;

  /** Report a recoverable input error during an independent field check. */
  parameter(axis: string, value: unknown, reason: string, fix: string): void;

  /** Preserve one physical request as an actionable producer refusal. */
  refuse(axis: string, value: unknown, reason: string, fix: string): never;
}
