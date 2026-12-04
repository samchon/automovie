import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";
import { StageCarrierConstruction } from "../internal/stage-prop-geometry/StageCarrierConstruction";

/** Public operations for Auto Movie Archetype Stage Holster. */
export namespace AutoMovieArchetypeStageHolster {
  /**
   * Worn belt holster silhouette.
   *
   * A separate little carrier with a raised or lowered socket and a
   * wearer-facing belt hook.
   *
   * @param params The scene id, optional display dimensions and this carrier's
   *   own fit options.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageHolster.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageHolster.Affordance,
    AutoMovieArchetypeStageHolster.Dimension
  > {
    return StageCarrierConstruction("holster", params, seed, (builder, d) => {
      builder.box(
        "loop",
        AutoMovieEngineVector3.create(0.01, 0.06, 0.06),
        AutoMovieEngineVector3.create(0, 0, 0),
        {
          color: "#2c2f33",
        },
      );
      builder.box(
        "pouch",
        AutoMovieEngineVector3.create(0.04, d.depth!, 0.07),
        AutoMovieEngineVector3.create(0.025, d.ride! - d.depth! / 2, 0),
        { color: "#2c2f33" },
      );
      builder.affordance({
        id: "socket",
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0.025, d.ride!, 0),
        ),
        extent: null,
      });
      builder.affordance({
        id: "belt",
        kind: "hook",
        frame: StageCarrierConstruction.facingWearer(
          AutoMovieEngineVector3.create(0, 0, 0),
        ),
        extent: null,
      });
    });
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "depth" | "mass" | "ride";

  /**
   * The carriers' shared affordance ids, documented on
   * `AutoMovieArchetypeHolster.Affordance`. This producer builds `belt` and
   * `socket`.
   */
  export type Affordance = AutoMovieArchetypeHolster.Affordance;

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeHolster.IParams,
    "id" | "depth" | "mass"
  > {
    /** A model from this form's catalogue. */
    model?: AutoMovieArchetypeHolster.Ride;
  }
}
