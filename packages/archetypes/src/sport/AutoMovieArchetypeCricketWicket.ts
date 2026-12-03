import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Constructs the adult cricket wicket from its recipe. */
export namespace AutoMovieArchetypeCricketWicket {
  /**
   * An adult cricket wicket at the origin, with three separately named stumps
   * and two separately named bails across X.
   *
   * @param params Optional scene id.
   * @param seed Seed for stump diameter.
   * @returns The standing wicket with stumps and bails named as targets.
   */
  export function create(
    params: AutoMovieArchetypeCricketWicket.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCricketWicket.Affordance,
    "diameter"
  > {
    const draw: AutoMovieArchetypeDrawSession<"diameter"> =
      new AutoMovieArchetypeDrawSession(
        "cricketWicket",
        { diameter: "m" },
        seed,
        {},
      );
    const { diameter }: Record<"diameter", number> = draw.dimensions({
      diameter: AutoMovieArchetypeBand.metres(
        0.035,
        0.0381,
        "MCC Laws of Cricket 2026, Law 8.2",
      ),
    });
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeCricketWicket.Affordance,
      "diameter"
    > = new AutoMovieArchetypeBuilder({
      material: "wood",
      id: params.id,
      name: "cricket wicket",
      draw,
    });
    const height: number = 0.7112;
    const offset: number = (0.2286 - diameter) / 2;
    for (const [id, x] of [
      ["leftStump", -offset],
      ["middleStump", 0],
      ["rightStump", offset],
    ] as const) {
      builder.rod(
        id,
        diameter / 2,
        AutoMovieEngineVector3.create(x, 0, 0),
        AutoMovieEngineVector3.create(x, height, 0),
        {
          color: "#ead5ad",
        },
      );
      builder.affordance({
        id,
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(x, height / 2, 0),
        ),
        extent: null,
      });
    }
    for (const [id, sign] of [
      ["leftBail", -1],
      ["rightBail", 1],
    ] as const) {
      const x: number = (sign * offset) / 2;
      const y: number = height + 0.003;
      const barrel: number = 0.054 / 2;
      builder.rod(
        id,
        0.009,
        AutoMovieEngineVector3.create(x - barrel, y, 0),
        AutoMovieEngineVector3.create(x + barrel, y, 0),
        {
          color: "#ead5ad",
        },
      );
      builder.rod(
        `${id}Spigot`,
        0.004,
        AutoMovieEngineVector3.create(x - sign * (barrel + 0.0206), y, 0),
        AutoMovieEngineVector3.create(x + sign * (barrel + 0.035), y, 0),
        { color: "#ead5ad" },
      );
      builder.affordance({
        id,
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(x, y, 0),
        ),
        extent: null,
      });
    }
    // Assembly mass is provisional for staging because Law 8 gives no weight.
    return builder.build(1.5);
  }

  /*
   * Authorable settings and named aiming and inspection points for an adult wicket. The three stump
   * centers and two bail barrel centers have frames in model metres.
   */
  /**
   * The affordance ids, each an unrotated socket frame with `+Y` up that a
   * delivery aims at or an inspection reads:
   *
   * - `leftStump`, `middleStump`, `rightStump`: each stump's centre, halfway up
   *   its 28 in (0.7112 m) height, the outer two on `-X` and `+X` so the wicket
   *   is 9 in (0.2286 m) wide over the stumps.
   * - `leftBail`, `rightBail`: each bail's barrel centre, 3 mm above the stumps'
   *   tops, the left bail over the gap between the left and middle stumps on
   *   `-X` and the right bail over the other gap on `+X`.
   */
  export type Affordance =
    | "leftStump"
    | "middleStump"
    | "rightStump"
    | "leftBail"
    | "rightBail";

  /** Parameters accepted by this producer. */
  export interface IParams {
    /** Optional scene id; `cricketWicket` when absent. */
    id?: string;
  }
}
