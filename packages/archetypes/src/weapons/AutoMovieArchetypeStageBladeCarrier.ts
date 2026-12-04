import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";
import { HolsterRecipe } from "../internal/costume-fittings/HolsterRecipe";
import { StageBladeCarrierRecipe } from "../internal/stage-prop-geometry/StageBladeCarrierRecipe";
import { StageCarrierConstruction } from "../internal/stage-prop-geometry/StageCarrierConstruction";

/** Public operations for Auto Movie Archetype Stage Blade Carrier. */
export namespace AutoMovieArchetypeStageBladeCarrier {
  /**
   * Worn blade carrier silhouette.
   *
   * The classic digitized sheath forms stand upright from the base, with a
   * visible throat and wearer-facing hook. Both place their opening the same
   * way.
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
    params: AutoMovieArchetypeStageBladeCarrier.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageBladeCarrier.Affordance,
    AutoMovieArchetypeStageBladeCarrier.Dimension
  > {
    const kind: AutoMovieArchetypeStageBladeCarrier.Kind = params.kind;
    return StageCarrierConstruction(kind, params, seed, (builder, d) => {
      const length: number = d.length!;
      const thick: number = d.thickness! + HolsterRecipe.THROAT_LIP;
      builder.box(
        "body",
        AutoMovieEngineVector3.create(
          d.thickness!,
          length - HolsterRecipe.THROAT,
          d.width!,
        ),
        AutoMovieEngineVector3.create(
          0,
          (length - HolsterRecipe.THROAT) / 2,
          0,
        ),
        { color: "#4a3426" },
      );
      builder.box(
        "throat",
        AutoMovieEngineVector3.create(
          thick,
          HolsterRecipe.THROAT,
          d.width! + HolsterRecipe.THROAT_LIP,
        ),
        AutoMovieEngineVector3.create(0, length - HolsterRecipe.THROAT / 2, 0),
        { color: "#8a8d91" },
      );
      builder.affordance({
        id: "mouth",
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, length, 0),
        ),
        extent: null,
      });
      builder.affordance({
        id: "belt",
        kind: "hook",
        frame: StageCarrierConstruction.facingWearer(
          AutoMovieEngineVector3.create(
            -thick / 2,
            length - HolsterRecipe.THROAT / 2,
            0,
          ),
        ),
        extent: null,
      });
    });
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width";

  /**
   * The carriers' shared affordance ids, documented on
   * `AutoMovieArchetypeHolster.Affordance`. This producer builds `belt` and
   * `mouth`.
   */
  export type Affordance = AutoMovieArchetypeHolster.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = StageBladeCarrierRecipe.KINDS;

  /** The selected profile within this form. */
  export type Kind = "scabbard" | "sheath";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeHolster.IParams,
    "id" | "length" | "width" | "thickness" | "mass"
  > {
    /** The profile with the required outline. */
    kind: Kind;
    /** A compatible historical display profile identifier. */
    blade?: AutoMovieArchetypeHolster.Blade;
  }
}
