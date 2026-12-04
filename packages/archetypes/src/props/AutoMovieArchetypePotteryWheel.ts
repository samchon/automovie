import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";

/** Public operations for Auto Movie Archetype Pottery Wheel. */
export namespace AutoMovieArchetypePotteryWheel {
  /**
   * A potter's wheel: a wheel head turning on a stand, with a form of clay
   * thrown on it whose wall rises as the hands draw it up.
   *
   * The wheel stands on the floor at the origin, its head's axis along `+Y`.
   * `head` is the head's articulation, a crank that turns without limit, so an
   * act spins it. The clay is centred on the head: a lump and a wall of `clay`
   * radius whose top stands `start` above the head and rises by up to `rise` on
   * the `raise` slider as it is drawn up. Clay is round about the head's axis,
   * so every point of its wall at one height is the same contact in the turning
   * head's frame: `outside` is the wall's outer face at its top, facing `+Z`,
   * `inside` its inner face, facing `-Z`, both riding the rise.
   *
   * @param params The optional scene id.
   * @returns The wheel and its contacts, metres.
   */
  export function create(
    params: AutoMovieArchetypePotteryWheel.IParams = {},
  ): AutoMovieArchetype<
    AutoMovieArchetypePotteryWheel.Affordance,
    AutoMovieArchetypePotteryWheel.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypePotteryWheel.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "potteryWheel",
        { height: "m", clay: "m", rise: "m", mass: "kg" },
        undefined,
      );
    draw.derive("height", SIZE.height);
    draw.derive("clay", SIZE.clay);
    draw.derive("rise", SIZE.rise);
    draw.derive("mass", SIZE.mass);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypePotteryWheel.Affordance,
      AutoMovieArchetypePotteryWheel.Dimension
    > = new AutoMovieArchetypeBuilder({
      id: params.id ?? "potteryWheel",
      name: "potter's wheel",
      material: "steel",
      draw,
    });
    const top: number = SIZE.height;
    // A column under the head, so a seated potter's legs straddle it.
    builder.rod(
      "stand",
      0.06,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, top - 0.03, 0),
      {
        color: "#5b6168",
      },
    );
    builder.rod(
      "head",
      SIZE.head / 2,
      AutoMovieEngineVector3.create(0, top - 0.03, 0),
      AutoMovieEngineVector3.create(0, top, 0),
      {
        color: "#8a8f94",
      },
    );
    builder.rod(
      "lump",
      SIZE.clay,
      AutoMovieEngineVector3.create(0, top, 0),
      AutoMovieEngineVector3.create(0, top + 0.03, 0),
      {
        color: "#9c6b4a",
      },
    );
    builder.rod(
      "wall",
      SIZE.clay,
      AutoMovieEngineVector3.create(0, top + 0.03, 0),
      AutoMovieEngineVector3.create(0, top + SIZE.start, 0),
      {
        color: "#9c6b4a",
      },
    );
    builder.affordance({
      id: "head",
      kind: "crank",
      extent: null,
      parts: ["head"],
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, top, 0),
      ),
    });
    builder.affordance({
      id: "raise",
      kind: "slider",
      extent: null,
      travel: SIZE.rise,
      parts: ["wall"],
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, top + SIZE.start, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
    });
    builder.affordance({
      id: "outside",
      kind: "socket",
      rides: "raise",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, top + SIZE.start, SIZE.clay),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "inside",
      kind: "socket",
      rides: "raise",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          top + SIZE.start,
          SIZE.clay - SIZE.wall,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(SIZE.mass);
  }

  /**
   * The affordance ids. The wheel stands on the floor with its head's axis
   * along `+Y`, the clay centred on the head:
   *
   * - `head`: the wheel head's articulation at the centre of its top, 0.45 m up,
   *   a crank that turns without limit about the vertical, so an act spins it
   *   with the clay.
   * - `raise`: the clay wall's rise, a slider at the wall's top on the axis, 8 cm
   *   above the head, whose travel lifts the wall by up to 0.1 m along `+Y` as
   *   the hands draw it up.
   * - `outside`: the wall's outer face at its top, 6 cm out along `+Z`, a socket
   *   the outer hand presses, its `+Y` pointing out along `+Z`. It rides
   *   `raise`.
   * - `inside`: the wall's inner face at its top, 8 mm inside the outer face, a
   *   socket the inner fingers press, its `+Y` pointing in along `-Z`. It rides
   *   `raise`.
   *
   * The clay is round about the axis, so the outer and inner faces at one
   * height are the same contacts however far the head has turned.
   */
  export type Affordance = "head" | "raise" | "outside" | "inside";

  /** The head's height, the clay's radius, the rise and the mass. */
  export type Dimension = "height" | "clay" | "rise" | "mass";

  /** The scene id. */
  export interface IParams {
    /** The model's id, unique in a scene; `potteryWheel` when absent. */
    id?: string;
  }

  /** The wheel's size, metres and kilograms. */
  export interface ISize {
    /** The height of the head's top above the floor, metres. */
    height: number;

    /** The wheel head's diameter, metres. */
    head: number;

    /** The clay wall's outer radius about the head's axis, metres. */
    clay: number;

    /** The clay wall's thickness, metres. */
    wall: number;

    /** The height of the wall's top above the head at rest, metres. */
    start: number;

    /** The farthest the wall rises as it is drawn up, metres. */
    rise: number;

    /** The wheel's mass, kilograms. */
    mass: number;
  }
}

/*
 * A potter's wheel with a centred clay form. No source is read: the head's
 * height and diameter, the clay's size, how far its wall rises and the mass are
 * provisional construction estimates of a seated studio wheel.
 */
const SIZE: Readonly<AutoMovieArchetypePotteryWheel.ISize> = {
  height: 0.45,
  head: 0.3,
  clay: 0.06,
  wall: 0.008,
  start: 0.08,
  rise: 0.1,
  mass: 40,
};
