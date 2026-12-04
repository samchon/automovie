import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { type AutoMovieArchetypeStageBladeProp } from "./AutoMovieArchetypeStageBladeProp";
import { StageBladeConstruction } from "../internal/stage-prop-geometry/StageBladeConstruction";
import { StageFencingPropRecipe } from "../internal/stage-prop-geometry/StageFencingPropRecipe";

/** Public operations for Auto Movie Archetype Stage Fencing Prop. */
export namespace AutoMovieArchetypeStageFencingProp {
  /**
   * Padded fencing stage prop.
   *
   * A round visual guard and capped shaft surround the one-hand grip. The
   * selected profile determines the visible guard and colour. Every profile
   * declares its point; the sabre, which also touches with its blade, declares
   * the edge of its whole blade above the guard.
   *
   * @param params The scene identity and optional display length in metres,
   *   with the chosen fencing silhouette.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageFencingProp.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageFencingProp.Affordance,
    AutoMovieArchetypeStageFencingProp.Dimension
  > {
    const kind: AutoMovieArchetypeStageFencingProp.Kind = params.kind;
    return StageBladeConstruction(
      kind,
      params,
      seed,
      false,
      (builder, profile) => {
        StageBladeConstruction.roundGuard(builder, profile);
        if (kind === "sabre") {
          const {
            gripLength,
            guardRadius,
            guardDepth,
          }: StageBladeConstruction.IProfile = profile;
          builder.rod(
            "guardBow",
            guardDepth,
            AutoMovieEngineVector3.create(guardRadius * 0.82, gripLength, 0),
            AutoMovieEngineVector3.create(guardRadius * 0.45, guardDepth, 0),
            { color: "#6f6687", round: true },
          );
        }
      },
      kind === "sabre" ? StageFencingPropRecipe.SABRE_EDGE : undefined,
    );
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "length";

  /**
   * The affordance ids. The weapon stands along `+Y` from the handle's end at
   * the origin:
   *
   * - `grip`: the handle from its end, a handle one hand holds in a power grip,
   *   framed at its middle with `+X` up the weapon and `+Y` toward `-Z`; any
   *   turn about it is the same grasp.
   * - `point`: the blade's tip at the weapon's `length`, a working surface whose
   *   `+Y` runs out along the blade, where a touch lands.
   * - `edge`: a sabre's striking edge on the `+Z` side over `SABRE_EDGE`, the
   *   blade above the guard, a ledge whose `+Y` faces out along `+Z`. Only the
   *   sabre builds it.
   */
  export type Affordance = "grip" | "point" | "edge";

  /**
   * The sabre's striking part, as shares of its length from the handle's end:
   * its whole blade above the guard, which a sabre touch may land with (FIE
   * Technical Rules, the sabre's valid hit), taken from the guard's end at
   * 0.2.
   */
  export const SABRE_EDGE: StageBladeConstruction.Span =
    StageFencingPropRecipe.SABRE_EDGE;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = StageFencingPropRecipe.KINDS;

  /** The selected profile within this form. */
  export type Kind = "foil" | "epee" | "sabre";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeStageBladeProp.IParams,
    "id" | "length"
  > {
    /** The profile with the required outline. */
    kind: Kind;
  }
}
