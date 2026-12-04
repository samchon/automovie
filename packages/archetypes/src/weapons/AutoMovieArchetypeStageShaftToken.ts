import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";
import { ProjectileRecipe } from "../internal/stage-prop-geometry/ProjectileRecipe";
import { StageShaftTokenRecipe } from "../internal/stage-prop-geometry/StageShaftTokenRecipe";
import { StageTokenConstruction } from "../internal/stage-prop-geometry/StageTokenConstruction";
import { projectileFlight } from "../internal/stage-prop-geometry/projectileFlight";

/** Public operations for Auto Movie Archetype Stage Shaft Token. */
export namespace AutoMovieArchetypeStageShaftToken {
  /**
   * Slender shaft stage token.
   *
   * The arrow and bolt silhouettes share a model-space handle, seat and tip
   * mark along the shaft.
   *
   * @param params The scene id and this digital form's catalogue or sizing
   *   options.
   * @param seed Uses the original named draw session to resolve omitted
   *   settings.
   * @returns The digital model and its authored contact frames.
   * @throws {AutoMovieArchetypeRefusal} For inputs the selected catalogue
   *   profile cannot use.
   */
  export function create(
    params: AutoMovieArchetypeStageShaftToken.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeStageShaftToken.Affordance,
    AutoMovieArchetypeStageShaftToken.Dimension
  > {
    const kind: AutoMovieArchetypeStageShaftToken.Kind = params.kind;
    return StageTokenConstruction(kind, params, seed, (builder, d, model) => {
      const length: number = d.length!;
      const head: number = kind === "bolt" ? d.head! : 0;
      const r: number = d.diameter! / 2;
      builder.rod(
        "shaft",
        r,
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, length - head, 0),
        {
          color: "#b98d5b",
          surface: "wood",
        },
      );
      if (kind === "bolt")
        builder.rod(
          "head",
          d.headWidth! / 2,
          AutoMovieEngineVector3.create(0, length - head, 0),
          AutoMovieEngineVector3.create(0, length, 0),
          {
            color: "#55595f",
            density: ProjectileRecipe.STEEL_OVER_ASH,
            surface: "steel",
          },
        );
      builder.affordance({
        id: "shaft",
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, (length - head) / 2, 0),
          AutoMovieEngineVector3.create(0, 0, -1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "precision",
        aperture: 2 * r,
        length: length - head,
      });
      // Where the fingers pinch the shaft to set the nock on a string: just
      // ahead of the nock, a pinch's width along it.
      builder.affordance({
        id: "nockGrip",
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, PINCH, 0),
          AutoMovieEngineVector3.create(0, 0, -1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "precision",
        aperture: 2 * r,
        length: PINCH,
      });
      builder.affordance({
        id: "nock",
        kind: "socket",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, 0, 0),
          AutoMovieEngineVector3.create(0, -1, 0),
          AutoMovieEngineVector3.create(1, 0, 0),
        ),
        extent: null,
      });
      builder.affordance({
        id: "tip",
        kind: "surface",
        direction: "along",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, length, 0),
        ),
        extent: null,
      });
      return builder.build(d.mass!, {
        rests: "wood",
        ...projectileFlight(kind, model, r),
      });
    });
  }

  /**
   * The read shafts by kind: an arrow's `westminster`, the Westminster Abbey
   * arrow, and `az472`, Mary Rose arrow AZ472/19; a bolt's `nmm11461` and
   * `met33754`, NMM 11461 and Met 33754.
   */
  export type Model = "westminster" | "az472" | "nmm11461" | "met33754";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "head" | "headWidth" | "length" | "mass";

  /**
   * The projectiles' shared affordance ids, documented on
   * `AutoMovieArchetypeProjectile.Affordance`. This producer builds `shaft`,
   * `tip`, `nock` and `nockGrip`.
   */
  export type Affordance = AutoMovieArchetypeProjectile.Affordance;

  /** Accepted profiles sharing this producer's geometry and actor contacts. */
  export const KINDS = StageShaftTokenRecipe.KINDS;

  /** The selected profile within this form. */
  export type Kind = "arrow" | "bolt";

  /** The model identity, dimensions and this form's catalogue choices. */
  export interface IParams extends Pick<
    AutoMovieArchetypeProjectile.IParams,
    "id" | "length" | "diameter"
  > {
    /** The profile with the required outline. */
    kind: Kind;
    /** A model from this form's catalogue. */
    model?: Model;
  }
}

/*
 * How far ahead of the nock the fingers pinch the shaft to nock it, metres: a
 * fingertip pad's width (provisional).
 */
const PINCH: number = 0.03;
