import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createFireExtinguisherArchetype } from "../../../internal/handheld-accessories/createFireExtinguisherArchetype";

/** Public operations for Auto Movie Archetype Fire Extinguisher. */
export namespace AutoMovieArchetypeFireExtinguisher {
  /**
   * A stored-pressure fire extinguisher standing on its base.
   *
   * The cylinder stands along `+Y` from the base's centre at the origin. Its
   * valve sits on top: `handle` is the carrying handle on the valve with the
   * lever over it, both in one hand; `lever` is the operating lever, a hinge
   * squeezed down onto the handle to discharge; `pin` is the safety pin between
   * the two, a slider pulled out along `+X` before the lever can move; `ring` is
   * the pin's ring, riding it, where the free hand pulls. `nozzle` is the horn's
   * outlet ahead of the valve, its `+Y` the discharge direction, along `+Z`.
   *
   * The compiled model leaves the lever free to turn while the pin is in, and
   * only their contact stops it: play the pin first.
   *
   * @param params Source location, the unit or its sizes, and optional scene id.
   * @returns The extinguisher declaration and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypeFireExtinguisher.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFireExtinguisher.Affordance,
    AutoMovieArchetypeFireExtinguisher.Dimension
  > {
    return createFireExtinguisherArchetype(params);
  }

  /**
   * The affordance ids. The cylinder stands along `+Y` with the valve on top,
   * the horn toward `+Z` and the handle and lever reaching back toward `-Z`:
   *
   * - `handle`: the carrying handle behind the valve with the lever above it, a
   *   handle one hand closes on from above in a power grip, the palm on the
   *   lever and the fingers under the carrying handle, round the two together,
   *   its `+Y` up and its `+X` along `-Z`; the grasp exists at one turn only.
   * - `lever`: the operating lever's hinge between the valve's two cheeks, its
   *   `+Y` axis along `-X`, so that a positive turn presses the free end down
   *   until it meets the carrying handle.
   * - `leverTip`: the lever's free end, half the width back from the valve's
   *   middle, an unrotated button the fingers press, riding `lever`.
   * - `pin`: the safety pin under the lever, a slider pulled out along `+X` by up
   *   to 4 cm before the lever can move.
   * - `ring`: the pin's ring on its `+X` end, a handle the free hand pulls in a
   *   precision grip, 25 mm across, riding `pin`.
   * - `nozzle`: the horn's outlet half the width ahead of the valve's middle, a
   *   socket whose `+Y` is the discharge direction along `+Z`.
   */
  export type Affordance =
    | "handle"
    | "lever"
    | "leverTip"
    | "pin"
    | "ring"
    | "nozzle";

  /**
   * The units: one maker's dry-chemical extinguishers by the pounds of agent
   * they hold, 2.5 to 30, or `authored`, whose sizes the author states.
   */
  export type Kind =
    | "lb2_5"
    | "lb5"
    | "lb10"
    | "lb10Short"
    | "lb20"
    | "lb30"
    | "authored";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "lb2_5",
    "lb5",
    "lb10",
    "lb10Short",
    "lb20",
    "lb30",
    "authored",
  ];

  /**
   * The height from the base to the valve's top, the width from the lever's end
   * to the horn's, the cylinder's diameter, in metres, and the mass in kg.
   */
  export type Dimension = "height" | "width" | "diameter" | "mass";

  /**
   * Source location, unit and scene id, and the four sizes of an `authored`
   * unit, which every other kind fixes and refuses.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Authoring source location. */
    location: IAutoMovieCompilerLocation;

    /** Which unit; the 5 lb one when absent. */
    kind?: Kind;

    /** The model's id, unique in a scene; `extinguisher` when absent. */
    id?: string;
  }
}
