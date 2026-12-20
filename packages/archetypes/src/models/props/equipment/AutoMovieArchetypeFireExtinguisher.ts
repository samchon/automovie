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
   * valve sits on top: `handle` is the carrying handle under the valve, the
   * hand closing on it from below; `lever` is the operating lever above it, a
   * hinge the holding hand's fingers squeeze down by `lever` degrees to
   * discharge; `pin` is the safety pin through the valve, a slider pulled out
   * along `+X` by `pin` metres before the lever can move; `ring` is the pin's
   * ring, riding it, where the free hand pulls. `nozzle` is the horn's outlet
   * ahead of the valve, its `+Y` the discharge direction, along `+Z`.
   *
   * @param params Source location and optional scene id.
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
   *   lever and the fingers under the carrying handle, round the 36 mm of the
   *   two, its `+Y` up and its `+X` along `-Z`; the grasp exists at one turn
   *   only.
   * - `lever`: the operating lever's hinge above the handle, its `+Y` axis along
   *   `X`. The holding hand squeezes the lever down by up to 20 degrees to
   *   discharge.
   * - `leverTip`: the lever's free end 8 cm back from the valve, an unrotated
   *   button the fingers press, riding `lever`.
   * - `pin`: the safety pin through the valve, a slider pulled out along `+X` by
   *   up to 4 cm before the lever can move.
   * - `ring`: the pin's ring on its `+X` end, a handle the free hand pulls in a
   *   precision grip, 25 mm across, riding `pin`.
   * - `nozzle`: the horn's outlet 9 cm ahead of the valve, a socket whose `+Y` is
   *   the discharge direction along `+Z`.
   */
  export type Affordance =
    | "handle"
    | "lever"
    | "leverTip"
    | "pin"
    | "ring"
    | "nozzle";

  /** The height, the diameter and the mass. */
  export type Dimension = "height" | "diameter" | "mass";

  /** Source location and scene id. */
  export interface IParams {
    /** Authoring source location. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `extinguisher` when absent. */
    id?: string;
  }

  /** The extinguisher's size. */
  export interface ISize {
    /** Base to valve top, metres. */
    height: number;

    /** The cylinder's diameter, metres. */
    diameter: number;

    /** The width with the valve, metres. */
    width: number;

    /** The mass, kilograms. */
    mass: number;

    /** The lever's squeeze, degrees. */
    lever: number;

    /** The pin's pull, metres. */
    pin: number;
  }
}
