import "@automovie/engine";

import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeGoal } from "../AutoMovieArchetypeGoal";
import { GOAL_BANDS } from "../constants/GOAL_BANDS";
import { GoalBuildData } from "./GoalBuildData";

/*
 * The recorded profiles, draw and shared post contacts for goal and net
 * producers.
 */
export namespace GoalBuild {
  /*
   * The bands declared for the original goal and net kinds.
   */
  export const BANDS: typeof GOAL_BANDS = GOAL_BANDS;

  /*
   * What draw prepares for its caller.
   */
  export interface IDrawResult<Id extends AutoMovieArchetypeGoal.Affordance> {
    /*
     * The prepared `builder` this call returns.
     */
    builder: AutoMovieArchetypeBuilder<Id, AutoMovieArchetypeGoal.Dimension>;

    /*
     * The prepared `d` this call returns.
     */
    d: Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>;
  }

  /*
   * Draw the supplied profile with its original goal seed and prepare a
   * builder.
   */
  export function draw<Id extends AutoMovieArchetypeGoal.Affordance>(
    kind: AutoMovieArchetypeGoal.Kind,
    params: Readonly<Omit<AutoMovieArchetypeGoal.IParams, "kind">>,
    seed: number | undefined,
  ): IDrawResult<Id> {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGoal.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "goal",
        AutoMovieArchetypeGoal.UNITS,
        seed,
        params,
      );
    const net: AutoMovieArchetypeDrawSession.IModel<
      AutoMovieArchetypeGoal.Net,
      AutoMovieArchetypeGoal.Dimension
    > = draw.model("net", params.net, AutoMovieArchetypeGoal.NETS[kind]);
    const d: Partial<Record<AutoMovieArchetypeGoal.Dimension, number>> = {
      ...draw.dimensions(BANDS[kind], BANDS),
      ...net.figures,
    };
    const builder: AutoMovieArchetypeBuilder<
      Id,
      AutoMovieArchetypeGoal.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name:
        net.name === undefined
          ? AutoMovieArchetypeGoal.NAMES[kind]
          : `${net.name}'s ${AutoMovieArchetypeGoal.NAMES[kind]}`,
      draw,
    });
    return { builder, d };
  }

  /*
   * Declare both post contacts at the drawn height and original lateral
   * positions.
   * Parameter builder: The goal or net builder that receives both bar contacts.
   * Parameter x: The lateral distance to each post centre, in metres.
   * Parameter height: The graspable height of each post measured from the floor, in
   * metres.
   * Parameter aperture: The post section in metres for a square bar. Omit it for a
   * round post.
   */
  export function posts(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeGoal.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >,
    x: number,
    height: number,
    aperture?: number,
  ): void {
    for (const [id, sign] of [
      ["leftPost", 1],
      ["rightPost", -1],
    ] as const)
      builder.affordance({
        id,
        kind: "bar",
        symmetry: aperture === undefined ? "round" : "half",
        frame: AutoMovieArchetypeFrame.facing(
          GoalBuildData.v(sign * x, height / 2, 0),
          GoalBuildData.v(0, 0, 1),
          GoalBuildData.v(0, 1, 0),
        ),
        extent: null,
        grip: "power",
        ...(aperture === undefined ? {} : { aperture }),
        length: height,
      });
  }
}
