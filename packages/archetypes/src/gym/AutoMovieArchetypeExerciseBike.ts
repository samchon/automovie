import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeExerciseBikeData } from "./internal/AutoMovieArchetypeExerciseBikeData";

/** Constructs the exercise bike archetype from its recipe. */
export namespace AutoMovieArchetypeExerciseBike {
  /**
   * A stationary exercise bike (an indoor cycle): a frame on a floor base with
   * a saddle, a handlebar, a crank and two pedals.
   *
   * It stands with its bottom bracket over the origin and its front toward
   * `+Z`, the rider facing `+Z`. The `crank` turns both arms, the left one
   * (`+X`) straight up at rest and a positive travel pedalling forward; each
   * pedal rides it and stays level. The rider sits astride the `saddle`, behind
   * and above the bracket, and holds `leftGrip` and `rightGrip` at the
   * handlebar's ends.
   *
   * @param params Any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The bike.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeExerciseBike.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeExerciseBike.Affordance,
    AutoMovieArchetypeExerciseBike.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeExerciseBike.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeExerciseBike.Dimension>(
        "exerciseBike",
        AutoMovieArchetypeExerciseBike.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeExerciseBike.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeExerciseBike.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeExerciseBike.Affordance,
      AutoMovieArchetypeExerciseBike.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name: "exercise bike",
      draw,
    });
    const steel: string = "#55595f";
    const saddle: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      d.saddleHeight,
      -AutoMovieArchetypeExerciseBike.SETBACK,
    );
    const bars: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      d.handlebarHeight,
      AutoMovieArchetypeExerciseBike.REACH,
    );
    builder.box(
      "base",
      AutoMovieEngineVector3.create(
        AutoMovieArchetypeExerciseBike.FOOTPRINT.width,
        0.06,
        AutoMovieArchetypeExerciseBike.FOOTPRINT.length,
      ),
      AutoMovieEngineVector3.create(0, 0.03, 0),
      { color: "#2c2f33" },
    );
    builder.rod(
      "seatPost",
      AutoMovieArchetypeExerciseBike.TUBE,
      AutoMovieEngineVector3.create(0, 0.06, saddle.z),
      AutoMovieEngineVector3.create(0, saddle.y - 0.03, saddle.z),
      { color: steel },
    );
    builder.rod(
      "stem",
      AutoMovieArchetypeExerciseBike.TUBE,
      AutoMovieEngineVector3.create(0, 0.06, bars.z),
      AutoMovieEngineVector3.create(0, bars.y, bars.z),
      {
        color: steel,
      },
    );
    builder.rod(
      "downTube",
      AutoMovieArchetypeExerciseBike.TUBE,
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeExerciseBike.BRACKET,
        0,
      ),
      AutoMovieEngineVector3.create(
        0,
        AutoMovieArchetypeExerciseBike.BRACKET,
        bars.z,
      ),
      {
        color: steel,
      },
    );
    builder.box(
      "saddle",
      AutoMovieEngineVector3.create(
        d.saddleWidth,
        0.03,
        AutoMovieArchetypeExerciseBike.SADDLE,
      ),
      AutoMovieEngineVector3.create(0, saddle.y - 0.015, saddle.z),
      {
        color: "#22262b",
      },
    );
    builder.affordance({
      id: "saddle",
      kind: "seat",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          0,
          saddle.y,
          saddle.z + AutoMovieArchetypeExerciseBike.SADDLE / 2,
        ),
      ),
      extent: null,
      depth: AutoMovieArchetypeExerciseBike.SADDLE,
      width: d.saddleWidth,
      astride: true,
      // The rider's feet rest on the two pedals the crank carries.
      footrests: { left: "leftPedal", right: "rightPedal" },
    });
    builder.rod(
      "handlebar",
      AutoMovieArchetypeExerciseBike.GRIP / 2,
      AutoMovieEngineVector3.create(-d.handlebarWidth / 2, bars.y, bars.z),
      AutoMovieEngineVector3.create(d.handlebarWidth / 2, bars.y, bars.z),
      {
        color: "#1d1f22",
      },
    );
    for (const [id, sign] of [
      ["leftGrip", 1],
      ["rightGrip", -1],
    ] as const)
      builder.affordance({
        id,
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(
            sign * (d.handlebarWidth / 2 - 0.06),
            bars.y,
            bars.z,
          ),
        ),
        extent: null,
        grip: "power",
        aperture: AutoMovieArchetypeExerciseBike.GRIP,
        length: 0.12,
      });
    const half: number = AutoMovieArchetypeExerciseBike.STANCE / 2;
    builder.rod(
      "crank-left",
      0.01,
      AutoMovieEngineVector3.create(
        half,
        AutoMovieArchetypeExerciseBike.BRACKET,
        0,
      ),
      AutoMovieEngineVector3.create(
        half,
        AutoMovieArchetypeExerciseBike.BRACKET + d.crank,
        0,
      ),
      { color: "#8a8d91" },
    );
    builder.rod(
      "crank-right",
      0.01,
      AutoMovieEngineVector3.create(
        -half,
        AutoMovieArchetypeExerciseBike.BRACKET,
        0,
      ),
      AutoMovieEngineVector3.create(
        -half,
        AutoMovieArchetypeExerciseBike.BRACKET - d.crank,
        0,
      ),
      { color: "#8a8d91" },
    );
    builder.affordance({
      id: "crank",
      kind: "crank",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          half,
          AutoMovieArchetypeExerciseBike.BRACKET,
          0,
        ),
        AutoMovieEngineVector3.create(1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      radius: d.crank,
      parts: ["crank-left", "crank-right"],
    });
    for (const [id, sign] of [
      ["leftPedal", 1],
      ["rightPedal", -1],
    ] as const) {
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        sign * (half + AutoMovieArchetypeExerciseBike.PEDAL.width / 2),
        AutoMovieArchetypeExerciseBike.BRACKET + sign * d.crank,
        0,
      );
      builder.box(
        `pedal-${sign === 1 ? "left" : "right"}`,
        AutoMovieEngineVector3.create(
          AutoMovieArchetypeExerciseBike.PEDAL.width,
          0.02,
          AutoMovieArchetypeExerciseBike.PEDAL.depth,
        ),
        AutoMovieEngineVector3.create(at.x, at.y - 0.01, at.z),
        {
          color: "#22262b",
        },
      );
      builder.affordance({
        id,
        kind: "pedal",
        frame: AutoMovieArchetypeFrame.upright(at),
        extent: null,
        width: AutoMovieArchetypeExerciseBike.PEDAL.width,
        depth: AutoMovieArchetypeExerciseBike.PEDAL.depth,
        parts: [`pedal-${sign === 1 ? "left" : "right"}`],
        rides: "crank",
      });
    }
    return builder.build(d.mass);
  }

  /**
   * The floor footprint, metres: the Peloton Bike's 120 x 60 cm (see the
   * source).
   */
  export const FOOTPRINT: Readonly<IFootprint> = {
    length: 1.2,
    width: 0.6,
  };

  /** The bottom bracket's height above the floor, metres: an estimate. */
  export const BRACKET: number = 0.3;

  /** The posts' radius, metres: an estimate. */
  export const TUBE: number = 0.025;

  /** The saddle behind the bracket, metres: an estimate. */
  export const SETBACK: number = 0.2;

  /** The handlebar ahead of the bracket, metres: an estimate. */
  export const REACH: number = 0.45;

  /** The saddle's length, metres: an estimate. */
  export const SADDLE: number = 0.26;

  /** The handlebar's diameter, metres: an estimate. */
  export const GRIP: number = 0.03;

  /** The pedals' stance, metres: an estimate. */
  export const STANCE: number = 0.16;

  /** Each pedal's plate, metres: as `AutoMovieArchetypeBicycle`'s. */
  export const PEDAL: Readonly<IPedal> = {
    width: 0.09,
    depth: 0.08,
  };

  /**
   * The affordance ids:
   *
   * - `saddle`: the saddle, sat astride, `+Z` the way the rider faces.
   * - `leftGrip`, `rightGrip`: the handlebar's ends, taken from above.
   * - `crank`: the crank's axle, out of the left side.
   * - `leftPedal`, `rightPedal`: the pedals, riding the crank.
   */
  export type Affordance =
    | "saddle"
    | "leftGrip"
    | "rightGrip"
    | "crank"
    | "leftPedal"
    | "rightPedal";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `saddleHeight`: the saddle's top above the floor.
   * - `handlebarHeight`: the handlebar's axis above the floor.
   * - `handlebarWidth`: end to end.
   * - `saddleWidth`: the saddle's.
   * - `crank`: the arm's length.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "saddleHeight"
    | "handlebarHeight"
    | "handlebarWidth"
    | "saddleWidth"
    | "crank"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    saddleHeight: "m",
    handlebarHeight: "m",
    handlebarWidth: "m",
    saddleWidth: "m",
    crank: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `exerciseBike` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    saddleHeight: AutoMovieArchetypeBand.metres(
      0.8,
      1.05,
      AutoMovieArchetypeExerciseBikeData.UNREAD,
      true,
    ),
    handlebarHeight: AutoMovieArchetypeBand.metres(
      0.95,
      1.2,
      AutoMovieArchetypeExerciseBikeData.UNREAD,
      true,
    ),
    handlebarWidth: AutoMovieArchetypeBand.metres(
      0.45,
      0.55,
      AutoMovieArchetypeExerciseBikeData.UNREAD,
      true,
    ),
    saddleWidth: AutoMovieArchetypeBand.metres(
      0.14,
      0.18,
      AutoMovieArchetypeExerciseBikeData.UNREAD,
      true,
    ),
    crank: AutoMovieArchetypeBand.metres(
      0.165,
      0.175,
      "the common 165 to 175 mm crank arms; the Peloton manual read gives no crank length",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      61,
      61,
      AutoMovieArchetypeExerciseBikeData.PELOTON,
    ),
  };

  interface ICreatePedal {
    width: number;
    depth: number;
  }

  /** The bike's floor footprint, the shape of `FOOTPRINT`. */
  export interface IFootprint {
    /** Floor length along the bike, metres. */
    length: number;

    /** Floor width across the bike, metres. */
    width: number;
  }

  /** A pedal plate's size, the shape of `PEDAL`. */
  export interface IPedal {
    /** The pedal plate's width, metres. */
    width: number;

    /** The pedal plate's depth, metres. */
    depth: number;
  }
}
