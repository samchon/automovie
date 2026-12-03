import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Constructs the squash court archetype from its recipe. */
export namespace AutoMovieArchetypeSquashCourt {
  /**
   * A singles squash court at the World Squash Federation's dimensions: the
   * floor 9.75 m long along Z and 6.4 m wide along X, the front wall at +Z
   * standing to its 4.57 m out line, the side walls falling from it to the back
   * wall's 2.13 m out line, and the tin's top 48 cm above the floor across the
   * front wall. The model's origin is the floor's centre.
   *
   * A ball is out above a wall's out line, so the walls stand to their lines:
   * what they return is in play. `front`, `back` and `tin` are the walls' and
   * the tin's centres on their faces, `t` the floor's short-line centre a rally
   * returns to.
   *
   * @param params The model's id.
   * @param seed The seed; the court has no drawn dimension.
   * @returns The court.
   */
  export function create(
    params: AutoMovieArchetypeSquashCourt.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<AutoMovieArchetypeSquashCourt.Affordance, never> {
    const draw: AutoMovieArchetypeDrawSession<never> =
      new AutoMovieArchetypeDrawSession("squashCourt", {}, seed, {});
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeSquashCourt.Affordance,
      never
    > = new AutoMovieArchetypeBuilder({
      material: "concrete",
      id: params.id,
      name: "squash court",
      draw,
    });
    const wall: number = 0.1;
    const front: number = AutoMovieArchetypeSquashCourt.LENGTH / 2;
    builder.box(
      "frontWall",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeSquashCourt.WIDTH + 2 * wall,
        AutoMovieArchetypeSquashCourt.FRONT,
        wall,
      ),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeSquashCourt.FRONT / 2,
        front + wall / 2,
      ),
      { color: "#f4f4f0" },
    );
    builder.box(
      "backWall",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeSquashCourt.WIDTH + 2 * wall,
        AutoMovieArchetypeSquashCourt.BACK,
        wall,
      ),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeSquashCourt.BACK / 2,
        -front - wall / 2,
      ),
      { color: "#f4f4f0" },
    );
    for (const side of [-1, 1]) {
      const inner: number = (side * AutoMovieArchetypeSquashCourt.WIDTH) / 2;
      const outer: number =
        side * (AutoMovieArchetypeSquashCourt.WIDTH / 2 + wall);
      builder.convex(
        side < 0 ? "leftWall" : "rightWall",
        [inner, outer].flatMap((x: number): IAutoMovieVector3[] => [
          AutoMovieEngineVector3.create(x, 0, -front),
          AutoMovieEngineVector3.create(
            x,
            AutoMovieArchetypeSquashCourt.BACK,
            -front,
          ),
          AutoMovieEngineVector3.create(x, 0, front),
          AutoMovieEngineVector3.create(
            x,
            AutoMovieArchetypeSquashCourt.FRONT,
            front,
          ),
        ]),
        undefined,
        { color: "#f4f4f0" },
      );
    }
    builder.box(
      "tin",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeSquashCourt.WIDTH,
        AutoMovieArchetypeSquashCourt.TIN,
        0.02,
      ),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeSquashCourt.TIN / 2,
        front - 0.01,
      ),
      { color: "#c0392b" },
    );
    for (const [id, y, z] of [
      ["front", AutoMovieArchetypeSquashCourt.FRONT / 2, front],
      ["back", AutoMovieArchetypeSquashCourt.BACK / 2, -front],
      ["tin", AutoMovieArchetypeSquashCourt.TIN, front],
      ["t", 0, front - AutoMovieArchetypeSquashCourt.SHORT],
    ] as const)
      builder.affordance({
        id,
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, y, z),
        ),
        extent: null,
      });

    // A built court's nominal assembly mass; it never moves.
    return builder.build(20000);
  }

  /* Companion types and constants of {@link AutoMovieArchetypeSquashCourt.create}. */
  /**
   * `front` and `back`, the walls' centres; `tin`, the tin's top centre; `t`,
   * the short line's centre on the floor.
   */
  export type Affordance = "front" | "back" | "tin" | "t";

  /** Only the model's scene id; no dimension can be overridden. */
  export interface IParams {
    /** The model's id, unique in a scene; `squashCourt` when absent. */
    id?: string;
  }

  /** The floor's length, metres: WSF singles court, 9750 mm. */
  export const LENGTH: number = 9.75;

  /** The floor's width, metres: WSF singles court, 6400 mm. */
  export const WIDTH: number = 6.4;

  /** The front wall's out line, metres: WSF, 4570 mm. */
  export const FRONT: number = 4.57;

  /** The back wall's out line, metres: WSF, 2130 mm. */
  export const BACK: number = 2.13;

  /** The tin's top, metres: WSF, 480 mm. */
  export const TIN: number = 0.48;

  /** The short line's distance from the front wall, metres: WSF, 5440 mm. */
  export const SHORT: number = 5.44;
}
