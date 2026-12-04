import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeWaterPoloBallData } from "../internal/ball-equipment/AutoMovieArchetypeWaterPoloBallData";

/** Constructs the water polo ball archetype from its recipe. */
export namespace AutoMovieArchetypeWaterPoloBall {
  /**
   * A single water polo ball within the senior men's regulation size band. The
   * sphere's origin is its physical centre. That point is available to the
   * single-hand ball-custody and shot-resolution owners. The prop models the
   * ball's shape and mass for staging.
   *
   * @param params Scene identity and optional regulation dimensions.
   * @param seed Draws free dimensions within their bands.
   * @returns A spherical ball with the shared throw and catch affordances.
   */
  export function create(
    params: AutoMovieArchetypeWaterPoloBall.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeWaterPoloBall.Affordance,
    AutoMovieArchetypeWaterPoloBall.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeWaterPoloBall.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "waterPoloBall",
        AutoMovieArchetypeWaterPoloBall.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeWaterPoloBall.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeWaterPoloBall.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeWaterPoloBall.Affordance,
      AutoMovieArchetypeWaterPoloBall.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id,
      name: "water polo ball",
      material: "rubber",
      draw,
    });
    const radius: number = d.circumference / (2 * Math.PI);
    const center = AutoMovieEngineVector3.create(0, 0, 0);
    builder.ball("ball", radius, center, { color: "#edc93b" });
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.upright(center),
      extent: null,
      grip: "power",
      aperture: 2 * radius,
    });
    builder.affordance({
      id: "top",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, radius, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /* Physical circumference and mass and the spherical grip sites. */
  /**
   * The affordance ids:
   *
   * - `grip`: the ball's centre at the model's origin, an unrotated frame where
   *   one hand palms the ball in a power grip round its whole diameter. A
   *   player holds, throws and catches the ball with one hand here, and any
   *   turn is the same grasp.
   * - `top`: the ball's highest point, one radius above its centre, an unrotated
   *   frame with `+Y` up.
   */
  export type Affordance = "grip" | "top";
  /** Ball circumference and weight. */
  export type Dimension = "circumference" | "mass";
  /** Scene identity and optional fixes within the size and mass bands. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject id. */
    id?: string;
  }
  /** Units of the cited regulation dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    circumference: "m",
    mass: "kg",
  };
  /** Regulation circumference for the senior men's game and regulation mass. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    circumference: AutoMovieArchetypeBand.metres(
      0.68,
      0.71,
      AutoMovieArchetypeWaterPoloBallData.RULES,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.4,
      0.45,
      AutoMovieArchetypeWaterPoloBallData.RULES,
    ),
  };
}
