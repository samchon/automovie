import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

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
   * @param params The optional scene id.
   * @returns The hose line and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypeHoseLine.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeHoseLine.Affordance,
    AutoMovieArchetypeHoseLine.Dimension
  > {
    const tip: number = SIZE.length;
    const start: number = tip - SIZE.nozzle;
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeHoseLine.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "hoseLine",
        { bore: "m", length: "m", mass: "kg" },
        undefined,
      );
    draw.derive("bore", SIZE.bore);
    draw.derive("length", SIZE.length);
    draw.derive("mass", SIZE.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeHoseLine.Affordance,
      AutoMovieArchetypeHoseLine.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "hose",
      name: "hose line",
      material: "rubber",
      draw,
    });
    // The line bends where the operator holds it: the run behind the nozzle
    // turns on the `flex` joint there, so the nozzle sweeps while the run
    // behind, and the backup's grip on it, stays where the backup holds it.
    // The hold is the nozzle's rear 0.1 m, so the holding hand's breadth ends
    // clear behind the bail the free hand hooks, opened or shut.
    const hold: number = tip - SIZE.nozzle + 0.05;
    const bend: number = hold;
    builder.rod(
      "hose",
      SIZE.outer / 2,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, 0, bend),
      {
        color: "#d8c9a3",
      },
    );
    builder.rod(
      "lead",
      SIZE.outer / 2,
      AutoMovieEngineVector3.create(0, 0, bend),
      AutoMovieEngineVector3.create(0, 0, start),
      {
        color: "#d8c9a3",
      },
    );
    // The bend turns about the vertical (`flex`) and, riding it, tips about
    // the across axis (`flexPitch`), so the nozzle can be aimed down or
    // swept while the run behind keeps its place.
    builder.ball(
      "knuckle",
      SIZE.outer / 2,
      AutoMovieEngineVector3.create(0, 0, bend),
      { color: "#d8c9a3" },
    );
    builder.affordance({
      id: "flex",
      kind: "wheel",
      extent: null,
      travel: SIZE.flex,
      parts: ["knuckle"],
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, bend),
      ),
    });
    builder.affordance({
      id: "flexPitch",
      kind: "wheel",
      extent: null,
      travel: SIZE.flex,
      rides: "flex",
      parts: ["hose"],
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, bend),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
    });
    builder.rod(
      "nozzle",
      0.035,
      AutoMovieEngineVector3.create(0, 0, start),
      AutoMovieEngineVector3.create(0, 0, tip),
      {
        color: "#3d3d3d",
      },
    );
    builder.box(
      "bailBar",
      AutoMovieEngineVector3.create(0.09, 0.01, 0.01),
      AutoMovieEngineVector3.create(0, 0.06, tip - 0.08),
      {
        color: "#b8b8b8",
      },
    );
    builder.affordance({
      id: "nozzle",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, hold),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: 0.07,
      length: 0.1,
    });
    builder.affordance({
      id: "bail",
      kind: "hinge",
      extent: null,
      travel: SIZE.bail,
      parts: ["bailBar"],
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0.035, tip - 0.08),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
    });
    builder.affordance({
      id: "bailTip",
      kind: "handle",
      symmetry: "none",
      rides: "bail",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0.06, tip - 0.08),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "hook",
      aperture: 0.01,
      length: 0.09,
    });
    builder.affordance({
      id: "backup",
      kind: "handle",
      symmetry: "round",
      rides: "flexPitch",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, tip - SIZE.nozzle - SIZE.spacing),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
      ),
      extent: null,
      grip: "power",
      aperture: SIZE.outer,
      length: 0.3,
    });
    builder.affordance({
      id: "tip",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, tip),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(SIZE.mass);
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

  /** The scene id. */
  export interface IParams {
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

/*
 * A charged 1 3/4 in (44 mm) attack line with a fog nozzle, the hand line a
 * two-member team advances. The hose's bore is its trade size; its outer
 * diameter, the nozzle's proportions, the members' spacing, the bail's swing
 * and the charged segment's mass are provisional estimates.
 */
const SIZE: Readonly<AutoMovieArchetypeHoseLine.ISize> = {
  bore: 0.0445,
  outer: 0.055,
  length: 3,
  nozzle: 0.25,
  spacing: 1,
  bail: 90,
  flex: 45,
  mass: 9,
};
