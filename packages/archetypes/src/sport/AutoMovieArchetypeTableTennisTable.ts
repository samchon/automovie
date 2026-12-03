import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Constructs the table tennis table archetype from its recipe. */
export namespace AutoMovieArchetypeTableTennisTable {
  /**
   * A table tennis table at the ITTF Laws' dimensions: the playing surface 2.74
   * m long along Z and 1.525 m wide along X, lying 76 cm above the floor (Law
   * 2.1.1), with a net 15.25 cm high across its middle whose posts stand 15.25
   * cm outside the side lines (Law 2.2.2), on four legs. The model's origin is
   * the floor under the net's centre.
   *
   * `surface` is the playing surface's centre, `net` the top of the net's
   * centre, and `end` and `far` the middles of the two end lines, where a
   * server stands behind and a receiver faces.
   *
   * @param params The model's id.
   * @param seed The seed; the table has no drawn dimension.
   * @returns The table.
   */
  export function create(
    params: AutoMovieArchetypeTableTennisTable.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<AutoMovieArchetypeTableTennisTable.Affordance, never> {
    const draw: AutoMovieArchetypeDrawSession<never> =
      new AutoMovieArchetypeDrawSession("tableTennisTable", {}, seed, {});
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeTableTennisTable.Affordance,
      never
    > = new AutoMovieArchetypeBuilder({
      material: "wood",
      id: params.id,
      name: "table tennis table",
      draw,
    });
    const top: number = 0.025;
    const leg: number = 0.05;
    builder.box(
      "top",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeTableTennisTable.WIDTH,
        top,
        AutoMovieArchetypeTableTennisTable.LENGTH,
      ),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeTableTennisTable.HEIGHT - top / 2,
        0,
      ),
      { color: "#1d4f8f" },
    );
    builder.box(
      "net",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeTableTennisTable.WIDTH +
          2 * AutoMovieArchetypeTableTennisTable.NET,
        AutoMovieArchetypeTableTennisTable.NET,
        0.004,
      ),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeTableTennisTable.HEIGHT +
          AutoMovieArchetypeTableTennisTable.NET / 2,
        0,
      ),
      { color: "#f2f2f2" },
    );
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        builder.box(
          `leg-${x < 0 ? "left" : "right"}-${z < 0 ? "near" : "far"}`,
          AutoMovieEngineVector3.create(
            leg,
            AutoMovieArchetypeTableTennisTable.HEIGHT - top,
            leg,
          ),
          AutoMovieEngineVector3.create(
            x * (AutoMovieArchetypeTableTennisTable.WIDTH / 2 - 2 * leg),
            (AutoMovieArchetypeTableTennisTable.HEIGHT - top) / 2,
            z * (AutoMovieArchetypeTableTennisTable.LENGTH / 2 - 2 * leg),
          ),
          { color: "#2b2b2b" },
        );
    builder.affordance({
      id: "surface",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeTableTennisTable.HEIGHT,
          0,
        ),
      ),
      extent: null,
      width: AutoMovieArchetypeTableTennisTable.WIDTH,
      depth: AutoMovieArchetypeTableTennisTable.LENGTH,
    });
    builder.affordance({
      id: "net",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          0,
          AutoMovieArchetypeTableTennisTable.HEIGHT +
            AutoMovieArchetypeTableTennisTable.NET,
          0,
        ),
      ),
      extent: null,
    });
    for (const [id, z] of [
      ["end", -AutoMovieArchetypeTableTennisTable.LENGTH / 2],
      ["far", AutoMovieArchetypeTableTennisTable.LENGTH / 2],
    ] as const)
      builder.affordance({
        id,
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(
            0,
            AutoMovieArchetypeTableTennisTable.HEIGHT,
            z,
          ),
        ),
        extent: null,
      });

    // A competition table's assembly mass, nominal; it never moves.
    return builder.build(130);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeTableTennisTable.create}. */
  /**
   * `surface`, the playing surface's centre; `net`, the net's top centre; `end`
   * and `far`, the middles of the two end lines.
   */
  export type Affordance = "surface" | "net" | "end" | "far";

  /** Only the model's scene id; no dimension can be overridden. */
  export interface IParams {
    /** The model's id, unique in a scene; `tableTennisTable` when absent. */
    id?: string;
  }

  /** The playing surface's length, metres: ITTF Law 2.1.1, 2.74 m. */
  export const LENGTH: number = 2.74;

  /** The playing surface's width, metres: ITTF Law 2.1.1, 1.525 m. */
  export const WIDTH: number = 1.525;

  /**
   * The playing surface's height above the floor, metres: ITTF Law 2.1.1, 76
   * cm.
   */
  export const HEIGHT: number = 0.76;

  /**
   * The net's height above the playing surface, and its posts' reach outside
   * the side lines, metres: ITTF Law 2.2.2, 15.25 cm.
   */
  export const NET: number = 0.1525;
}
