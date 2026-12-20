import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createHoseLineArchetype } from "../../../internal/handheld-accessories/createHoseLineArchetype";

/** Public operations for Auto Movie Archetype Hose Line. */
export namespace AutoMovieArchetypeHoseLine {
  /**
   * A straight run of charged hose ending in a nozzle.
   *
   * The line runs along `+Z` from its tail at the origin to the nozzle's tip at
   * its length, at the hose's own height. `nozzle` is the nozzle operator's
   * grip on the nozzle's body; `bail` is the shut-off bail on the nozzle, a
   * hinge swung back toward the operator to open the flow, and `bailTip` its
   * handle, riding it; `backup` is the backup member's grip, `spacing` behind
   * the nozzle, riding `flex`, the line's bend at the operator's hold, which
   * turns the run behind it about the vertical to either side; `tip` is the
   * outlet, its `+Y` the stream's direction along `+Z`.
   *
   * @param params Source location and optional scene id.
   * @returns The hose line declaration and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypeHoseLine.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHoseLine.Affordance,
    AutoMovieArchetypeHoseLine.Dimension
  > {
    return createHoseLineArchetype(params);
  }

  /**
   * The affordance ids. The line runs along `+Z` from its tail at the origin to
   * the nozzle's tip 3 m away:
   *
   * - `nozzle`: the nozzle operator's grip on the nozzle's body, 0.2 m behind the
   *   tip, a 0.1 m handle held in a power grip round its 7 cm, with `+Y` up and
   *   `+X` along `+Z`; any turn about it is the same grasp. The holding hand
   *   ends clear behind the bail.
   * - `bail`: the shut-off bail's hinge on top of the nozzle, 8 cm behind the
   *   tip, its `+Y` axis along `X`. Swinging it back toward the operator by up
   *   to 90 degrees opens the flow.
   * - `bailTip`: the bail's handle, a 9 cm bar the operator's fingers hook in a
   *   hook grip, riding `bail`; the grasp exists at one turn only.
   * - `backup`: the backup member's grip on the hose, 1.25 m behind the tip, a
   *   0.3 m handle held in a power grip round the hose's 55 mm, riding
   *   `flexPitch`.
   * - `tip`: the nozzle's outlet, a socket whose `+Y` is the stream's direction
   *   along `+Z`.
   * - `flex`: the line's bend at the operator's hold, 0.2 m behind the tip, an
   *   articulation that turns the run behind it about the vertical, up to 45
   *   degrees either way.
   * - `flexPitch`: the same bend's tilt about a level axis along `X`, up to 45
   *   degrees either way, riding `flex`; it carries the hose behind the bend.
   */
  export type Affordance =
    | "nozzle"
    | "bail"
    | "bailTip"
    | "backup"
    | "tip"
    | "flex"
    | "flexPitch";

  /** The bore, the length and the mass. */
  export type Dimension = "bore" | "length" | "mass";

  /** Source location and scene id. */
  export interface IParams {
    /** Authoring source location. */
    location: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `hose` when absent. */
    id?: string;
  }

  /** The line's size. */
  export interface ISize {
    /** The hose's trade bore, metres. */
    bore: number;

    /** The hose's outer diameter, metres. */
    outer: number;

    /** The modelled run, tail to tip, metres. */
    length: number;

    /** The nozzle's length, metres. */
    nozzle: number;

    /** The backup's grip behind the nozzle, metres. */
    spacing: number;

    /** The line's bend at the operator's hold to either side, degrees. */
    flex: number;

    /** The bail's swing, degrees. */
    bail: number;

    /** The charged run's mass, kilograms. */
    mass: number;
  }
}
