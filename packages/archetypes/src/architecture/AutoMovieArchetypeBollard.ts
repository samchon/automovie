import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import * as StreetFixtureDraw from "../internal/street-fixtures/StreetFixtureDraw";

/** Public operations for Auto Movie Archetype Bollard. */
export namespace AutoMovieArchetypeBollard {
  /**
   * A ground-standing steel bollard with a shaft grip and a top surface.
   *
   * The installed height and selected Reliance pipe diameter supply the shaft,
   * its bar and its top support. The lowest point of the fixture stands on Y =
   * 0.
   *
   * @param params The scene identifier, model choice and supported dimension
   *   overrides.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeBollard.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBollard.Affordance,
    AutoMovieArchetypeBollard.Dimension
  > {
    const {
      builder,
      d,
    }: StreetFixtureDraw.IFixture<AutoMovieArchetypeBollard.Affordance> =
      StreetFixtureDraw.begin("bollard", "bollard", "steel", params, seed);
    const height: number = d.height!;
    const diameter: number = d.diameter!;
    builder.rod(
      "shaft",
      diameter / 2,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, height, 0),
      {
        color: "#e2b714",
        surface: "steel",
      },
    );
    StreetFixtureDraw.shaft(builder, 0, height, diameter);
    builder.affordance({
      id: "top",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, 0),
      ),
      extent: null,
      width: diameter,
      depth: diameter,
    });
    return builder.build(d.mass!, { rests: "steel" });
  }

  /**
   * Reliance Foundry's R-1007 steel pipe bollards, each fixing the pipe's
   * diameter and the bollard's mass:
   *
   * - `R-1007-04`: a 4.50 in pipe, 76 lb; the default.
   * - `R-1007-06`: a 6.625 in pipe, 133 lb.
   * - `R-1007-08`: an 8.625 in pipe, 200 lb.
   * - `R-1007-10`: a 10.750 in pipe, 284 lb.
   */
  export type Model = "R-1007-04" | "R-1007-06" | "R-1007-08" | "R-1007-10";

  /**
   * The affordance ids:
   *
   * - `post`: the whole shaft from the ground to its top, a bar a hand grips in a
   *   power grip round the shaft's `diameter`. Its frame sits on the axis
   *   halfway up, with `+X` up the shaft and `+Y` along `+Z`; any turn about
   *   the shaft is the same grasp.
   * - `top`: the centre of the shaft's top at `height`, an unrotated surface
   *   frame with `+Y` up, the `diameter` across, where something rests or a
   *   person sits.
   */
  export type Affordance = "post" | "top";

  /** The dimensions an author may fix, in the same units. */
  export type Fixed = "height";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "diameter" | "height" | "mass";

  /**
   * The numeric overrides and optional scene identifier. The model fixes the
   * pipe diameter and mass.
   */
  export interface IParams extends Partial<Record<Fixed, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** The measured pipe model, drawn from the seed when omitted. */
    model?: Model;
  }
}
