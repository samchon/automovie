import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";
import type { AutoMovieArchetypeObstacle } from "../../architecture/AutoMovieArchetypeObstacle";
import { OBSTACLE_BANDS } from "../../architecture/constants/OBSTACLE_BANDS";
import { TIE_SIZES } from "../../architecture/constants/TIE_SIZES";
import { FixtureDraw } from "./FixtureDraw";

/*
 * The draw and forward-facing ledge shared by ground obstacles with a
 * rectangular top.
 */
export namespace ObstacleDraw {
  /*
   * The obstacle's seeded dimensions and its empty builder.
   */
  export interface IObstacle<Id extends string> {
    /*
     * A fresh builder with the drawn identity and physical material.
     */
    builder: AutoMovieArchetypeBuilder<
      Id,
      AutoMovieArchetypeObstacle.Dimension
    >;
    /*
     * Values in metres, kilograms or kilograms per metre.
     */
    d: Partial<Record<AutoMovieArchetypeObstacle.Dimension, number>>;
  }
  /*
   * Admit a saved obstacle's section and length choices and draw its free
   * measurements.
   * Parameter kind: The fixed profile.
   * Parameter name: The readable display name.
   * Parameter material: The obstacle's physical material.
   * Parameter params: The scene identifier, dimension overrides and optional
   * crosstie sizes.
   * Parameter seed: The seed for unresolved dimensions and choices.
   * Parameter acoustic: Its acoustic class, which a composite declares.
   * Returns: The dimensions and the builder awaiting the selected geometry.
   * For a model or dimension the given
   * profile cannot admit.
   */
  export function begin<Id extends string>(
    kind: AutoMovieArchetypeObstacle.Kind,
    name: string,
    material: AutoMovieArchetypeMaterial.Kind,
    params: Omit<AutoMovieArchetypeObstacle.IParams, "kind">,
    seed?: number,
    acoustic?: AutoMovieAcousticMaterial,
  ): IObstacle<Id> {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeObstacle.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "obstacle",
        FixtureDraw.obstacle,
        seed,
        params,
      );
    const section: Readonly<
      Partial<Record<AutoMovieArchetypeObstacle.Dimension, number>>
    > = draw.model("section", params.section, TIE_SIZES.section[kind]).figures;
    const length: Readonly<
      Partial<Record<AutoMovieArchetypeObstacle.Dimension, number>>
    > = draw.model(
      "tieLength",
      params.tieLength,
      TIE_SIZES.length[kind],
    ).figures;
    const d: Partial<Record<AutoMovieArchetypeObstacle.Dimension, number>> = {
      ...draw.dimensions(OBSTACLE_BANDS[kind], OBSTACLE_BANDS),
      ...section,
      ...length,
    };
    const builder: AutoMovieArchetypeBuilder<
      Id,
      AutoMovieArchetypeObstacle.Dimension
    > = new AutoMovieArchetypeBuilder({
      material,
      acoustic,
      id: params.id,
      name,
      draw,
    });
    return { builder, d };
  }
  /*
   * The contact ids ledge builds or reads.
   */
  export type LedgeContact = "top" | "edge";
  /*
   * Put a standing surface and a ledge on the top rectangle.
   * Parameter builder: The builder holding the obstacle's parts.
   * Parameter height: The top above the floor, metres.
   * Parameter length: The top measured along X, metres.
   * Parameter depth: The top measured along Z, metres.
   * Parameter centre: The middle of the top along Z, metres.
   */
  export function ledge(
    builder: FixtureDraw.IContactWriter<LedgeContact>,
    height: number,
    length: number,
    depth: number,
    centre: number,
  ): void {
    builder.affordance({
      id: "top",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, centre),
      ),
      extent: null,
      width: length,
      depth,
    });
    builder.affordance({
      id: "edge",
      kind: "ledge",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, height, centre + depth / 2),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      length,
    });
  }
}
