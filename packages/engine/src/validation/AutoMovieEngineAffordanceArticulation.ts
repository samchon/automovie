import type {
  IAutoMovieAffordance,
  IAutoMovieAffordanceArticulation,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { AutoMovieEngineAffordanceValidation } from "./AutoMovieEngineAffordanceValidation";

/**
 * Coordinates of coupled articulations: one independent degree of freedom,
 * reversible authored inputs and the actual travel of a requested joint.
 */
export namespace AutoMovieEngineAffordanceArticulation {
  /** The kinds whose travel moves parts and carried affordances. */
  export const KINDS: readonly IAutoMovieAffordance["kind"][] = [
    "hinge",
    "slider",
    "knob",
    "button",
    "trigger",
    "crank",
    "wheel",
    "pedal",
  ];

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
    if (surface.kind !== "surface" || surface.rides === undefined)
      return undefined;
    const joints: IAutoMovieAffordance[] = (affordances ?? []).filter(
      (candidate: IAutoMovieAffordance): boolean =>
        candidate.id === surface.rides,
    );
    const joint: IAutoMovieAffordance | undefined = joints[0];
    if (joints.length !== 1 || joint === undefined || !KINDS.includes(joint.kind))
      return undefined;
    const mounted: readonly string[] = joint.parts ?? [];
    const chosen: string | undefined =
      surface.materialPart ?? (mounted.length === 1 ? mounted[0] : undefined);
    if (chosen === undefined || !mounted.includes(chosen)) return undefined;
    const matches: IAutoMovieModelPart[] = (parts ?? []).filter(
      (part: IAutoMovieModelPart): boolean => part.id === chosen,
    );
    const part: IAutoMovieModelPart | undefined = matches[0];
    if (
      matches.length !== 1 ||
      part === undefined ||
      part.attachedBone !== null ||
      (part.geometry.type === "mesh" &&
        (part.geometry.mesh.skin !== null ||
          (part.geometry.mesh.targets?.length ?? 0) !== 0))
    )
      return undefined;
    return part;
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
    const path: IAutoMovieAffordance[] | null = chain(affordances, id);
    return path === null ? null : path[path.length - 1]!.id;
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
    const path: IAutoMovieAffordance[] | null = chain(affordances, id);
    if (path === null)
      return (value: number): IAutoMovieAffordanceArticulation.IInput => ({
        success: false,
        kind: "reference",
        id,
        travel: value,
      });
    return (value: number): IAutoMovieAffordanceArticulation.IInput => {
      let travel: number = value;
      for (let k: number = 0; k < path.length; k++) {
        const at: IAutoMovieAffordance = path[k]!;
        const { minimum, maximum } = AutoMovieEngineAffordanceValidation.affordanceTravelRange(at);
        if (
          (minimum !== null && travel < minimum) ||
          (maximum !== null && travel > maximum)
        )
          return { success: false, kind: "range", id: at.id, travel };
        if (at.follows === undefined)
          return { success: true, id: at.id, travel };
        if (at.follows.reversible !== true)
          return {
            success: false,
            kind: "follower",
            id: at.id,
            travel,
            leader: at.follows.id,
          };
        const leading: number | null = AutoMovieEngineAffordanceValidation.affordanceLeadingTravel(
          at.follows,
          travel,
          AutoMovieEngineAffordanceValidation.affordanceTravelRange(path[k + 1]!),
        );
        if (leading === null)
          return {
            success: false,
            kind: "inverse",
            id: at.id,
            travel,
            leader: at.follows.id,
          };
        travel = leading;
      }
      return { success: false, kind: "reference", id, travel: value };
    };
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
    const path: IAutoMovieAffordance[] | null = chain(affordances, id);
    if (path === null) return null;
    const degree: string = path[path.length - 1]!.id;
    let value: number = 0;
    let found: boolean = false;
    for (const [authored, requested] of Object.entries(state)) {
      if (leader(affordances, authored) !== degree) continue;
      if (found) return null;
      const resolved: IAutoMovieAffordanceArticulation.IInput = prepareInput(
        affordances,
        authored,
      )(requested);
      if (!resolved.success) return null;
      found = true;
      value = resolved.travel;
    }
    for (let k: number = path.length - 2; k >= 0; k--)
      value = AutoMovieEngineAffordanceValidation.affordanceFollowedTravel(path[k]!.follows!, value);
    return value;
  }

  /*
   * A coordinate's articulations, upstream through follows, or null for an
   * invalid reference or cycle.
   */
  function chain(
    affordances: readonly IAutoMovieAffordance[],
    id: string,
  ): IAutoMovieAffordance[] | null {
    const path: IAutoMovieAffordance[] = [];
    function named(name: string): IAutoMovieAffordance | undefined {
      return [...affordances].reverse().find(
        (affordance: IAutoMovieAffordance): boolean => affordance.id === name,
      );
    }
    let at: IAutoMovieAffordance | undefined = named(id);
    for (;;) {
      if (at === undefined || !KINDS.includes(at.kind) || path.includes(at))
        return null;
      path.push(at);
      if (at.follows === undefined) return path;
      at = named(at.follows.id);
    }
  }
}
