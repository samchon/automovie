import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { TabletopStack } from "../internal/handheld-accessories/TabletopStack";

/** Constructs a plain plastic die cube with upper pinch and stacking sockets. */
export namespace AutoMovieArchetypeDie {
  /**
   * Build a six-sided plastic die resting on its lower face at Y zero.
   *
   * The cube spans 0.016 metres on each axis. Its full side sets the grip
   * aperture at the upper face.
   *
   * @param params Optional scene ID, defaulting to `die`.
   * @returns The unmarked cube with its upper pinch and two stacking sockets.
   */
  export function create(
    params: AutoMovieArchetypeDie.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypeDie.Affordance,
    AutoMovieArchetypeDie.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDie.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "die",
        { side: "m", mass: "kg" },
        undefined,
      );
    draw.derive("side", DIE.side);
    draw.derive("mass", DIE.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeDie.Affordance,
      AutoMovieArchetypeDie.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "die",
      name: "die",
      material: "plastic",
      draw,
    });
    builder.box(
      "cube",
      AutoMovieEngineVector3.create(DIE.side, DIE.side, DIE.side),
      AutoMovieEngineVector3.create(0, DIE.side / 2, 0),
      { color: "#f2f0ea" },
    );
    TabletopStack.contacts(builder, DIE.side, DIE.side);
    return builder.build(DIE.mass);
  }

  /**
   * The affordance ids. The die rests on one face at the origin:
   *
   * - `grip`: the centre of the upper face, a handle the fingertips pinch in a
   *   precision grip across the cube's side, its `+Y` up; any turn about it is
   *   the same grasp.
   * - `base`: the resting face's centre at the origin, an unrotated socket set
   *   down on a table or on another die's `top`.
   * - `top`: the upper face's centre, one side up, an unrotated socket another
   *   die stacks on.
   */
  export type Affordance = TabletopStack.Contact;

  /** Cube side in metres and estimated whole mass in kilograms. */
  export type Dimension = "side" | "mass";

  /** Optional scene ID for the fixed-size die. */
  export interface IParams {
    /** Scene object ID, defaulting to `die`. */
    id?: string;
  }

  /** The fixed cube side and estimated mass. */
  export interface IDie {
    /** Cube side, 0.016 metres. */
    side: number;

    /** Estimated whole die mass, 0.005 kilograms. */
    mass: number;
  }
}

/*
 * A six-sided die: "Common dice are small cubes, most often 1.6 cm (0.63 in)
 * across" (English Wikipedia, Dice, read 2026-11-21). The mass is not read, so
 * it is a provisional estimate.
 */
const DIE: Readonly<AutoMovieArchetypeDie.IDie> = { side: 0.016, mass: 0.005 };
