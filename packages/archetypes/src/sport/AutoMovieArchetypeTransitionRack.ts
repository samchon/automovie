import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeTransitionRackData } from "../internal/track-apparatus/AutoMovieArchetypeTransitionRackData";

/** Constructs the transition rack archetype from its recipe. */
export namespace AutoMovieArchetypeTransitionRack {
  /**
   * One bay of a triathlon transition rack: a horizontal bar on two A-frame
   * ends. Its origin is on the ground at the middle of the bay, the bar runs
   * along X and the bicycles stand along +Z and -Z of it. A bicycle racks by
   * its saddle nose on the bar's top (`bar`), the arrangement World Triathlon
   * allows where the race racks by the saddle. The bar's height is authored so
   * the saddle rests on it with both wheels on the ground.
   *
   * @param params Scene identity and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The bay with its bar-top surface.
   */
  export function create(
    params: AutoMovieArchetypeTransitionRack.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeTransitionRack.Affordance,
    AutoMovieArchetypeTransitionRack.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeTransitionRack.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "transitionRack",
        AutoMovieArchetypeTransitionRack.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeTransitionRack.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeTransitionRack.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeTransitionRack.Affordance,
      AutoMovieArchetypeTransitionRack.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "transition rack",
      material: "steel",
      draw,
    });
    const radius: number = AutoMovieArchetypeTransitionRack.BAR / 2;
    const axis: number = d.height - radius;
    builder.rod(
      "bar",
      radius,
      AutoMovieEngineVector3.create(-d.length / 2, axis, 0),
      AutoMovieEngineVector3.create(d.length / 2, axis, 0),
      { color: STEEL },
    );
    for (const [end, x] of [
      ["left", -d.length / 2],
      ["right", d.length / 2],
    ] as const)
      for (const [leg, z] of [
        ["front", 0.4],
        ["back", -0.4],
      ] as const)
        builder.rod(
          `${end}-${leg}`,
          radius,
          AutoMovieEngineVector3.create(x, 0, z),
          AutoMovieEngineVector3.create(x, axis, 0),
          {
            color: STEEL,
          },
        );
    builder.affordance({
      id: "bar",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, d.height, 0),
      ),
      extent: null,
      width: d.length,
      depth: AutoMovieArchetypeTransitionRack.BAR,
    });
    return builder.build(d.mass);
  }

  /* The transition rack's dimensions and bar contact. */
  /**
   * The affordance id `bar`: the bar's top, `height` above the ground at the
   * bay's middle, where a racked bicycle's saddle nose rests. Its frame is
   * unrotated, `+Y` up, and the surface runs the bay's `length` along `X` and
   * the bar's diameter (`BAR`) along `Z`.
   */
  export type Affordance = "bar";

  /** The bay's length, the bar top's height and the frame's mass. */
  export type Dimension = "length" | "height" | "mass";

  /** The bar's diameter, metres: an estimate. */
  export const BAR: number = 0.05;

  /** Scene identity and dimensions fixed within their bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    height: "m",
    mass: "kg",
  };

  /** Staged bands. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      1.5,
      3,
      AutoMovieArchetypeTransitionRackData.STAGED,
      true,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.8,
      1.3,
      AutoMovieArchetypeTransitionRackData.STAGED,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      15,
      30,
      AutoMovieArchetypeTransitionRackData.STAGED,
      true,
    ),
  };
}

/*
 * Frame colour.
 */
const STEEL: string = "#9aa1a6";
