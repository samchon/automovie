import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";

/** Constructs the ten-pin bowling lane from its recipe. */
export namespace AutoMovieArchetypeBowlingLane {
  /**
   * A ten-pin lane with the foul line at Z=0, the approach along −Z and the
   * first pin 60 ft along +Z.
   *
   * @param params Optional lane id.
   * @param seed Seed for permitted lane width.
   * @returns A coarse lane, lowered gutters, foul line and ten pin sockets.
   */
  export function create(
    params: AutoMovieArchetypeBowlingLane.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<AutoMovieArchetypeBowlingLane.Affordance, "width"> {
    const draw: AutoMovieArchetypeDrawSession<"width"> =
      new AutoMovieArchetypeDrawSession(
        "bowlingLane",
        { width: "m" },
        seed,
        {},
      );
    const { width }: Record<"width", number> = draw.dimensions({
      width: AutoMovieArchetypeBand.metres(
        41 * AutoMovieArchetypeUnits.INCH,
        42 * AutoMovieArchetypeUnits.INCH,
        "USBC Equipment Specifications, lane width 41.5 ± 0.5 in",
      ),
    });
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeBowlingLane.Affordance,
      "width"
    > = new AutoMovieArchetypeBuilder({
      material: "wood",
      id: params.id,
      name: "ten-pin bowling lane",
      draw,
    });
    const spacing: number = 12 * AutoMovieArchetypeUnits.INCH;
    const head: number = 60 * spacing;
    const length: number = head + 34.1875 * AutoMovieArchetypeUnits.INCH;
    const approach: number = 15 * spacing;
    const line: number = AutoMovieArchetypeUnits.INCH;
    const thick: number = 0.08;
    const gutter: number = 9.25 * AutoMovieArchetypeUnits.INCH;
    builder.box(
      "approach",
      AutoMovieEngineVector3.create(width + 2 * gutter, thick, approach - line),
      AutoMovieEngineVector3.create(0, -thick / 2, -(approach + line) / 2),
      { color: "#b68b52" },
    );
    builder.box(
      "foulLine",
      AutoMovieEngineVector3.create(width + 2 * gutter, thick, line),
      AutoMovieEngineVector3.create(0, -thick / 2, -line / 2),
      { color: "#24201e" },
    );
    builder.box(
      "lane",
      AutoMovieEngineVector3.create(width, thick, length),
      AutoMovieEngineVector3.create(0, -thick / 2, length / 2),
      {
        color: "#d8ad67",
      },
    );
    for (const [id, side] of [
      ["leftGutter", 1],
      ["rightGutter", -1],
    ] as const) {
      const x: number = (side * (width + gutter)) / 2;
      builder.box(
        id,
        AutoMovieEngineVector3.create(gutter, thick, length),
        AutoMovieEngineVector3.create(x, -0.11 - thick / 2, length / 2),
        { color: "#51555b" },
      );
      builder.affordance({
        id,
        kind: "surface",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(x, -0.11, length / 2),
        ),
        extent: null,
        width: gutter,
        depth: length,
      });
    }
    builder.affordance({
      id: "approach",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, -approach / 2),
      ),
      extent: null,
      width: width + 2 * gutter,
      depth: approach,
    });
    builder.affordance({
      id: "lane",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, length / 2),
      ),
      extent: null,
      width,
      depth: length,
    });
    builder.affordance({
      id: "foulLine",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    for (let row: number = 0; row < 4; ++row)
      for (let column: number = 0; column <= row; ++column) {
        const index: number = (row * (row + 1)) / 2 + column;
        const id: AutoMovieArchetypeBowlingLane.Pin =
          AutoMovieArchetypeBowlingLane.PINS[index]!;
        const point: ReturnType<typeof AutoMovieEngineVector3.create> =
          AutoMovieEngineVector3.create(
            (row / 2 - column) * spacing,
            0,
            head + (row * spacing * Math.sqrt(3)) / 2,
          );
        builder.rod(
          id,
          1.125 * AutoMovieArchetypeUnits.INCH,
          { ...point, y: -0.001 },
          point,
          {
            color: "#7a5d39",
          },
        );
        builder.affordance({
          id,
          kind: "socket",
          frame: AutoMovieArchetypeFrame.upright(point),
          extent: null,
        });
      }
    // A fixed lane uses a nominal assembly mass, independent of pin mass.
    return builder.build(1000);
  }

  /*
   * Authorable settings and local support and aim targets of the ten-pin lane. Pin sockets are numbered
   * from the headpin to the last row, which gives each separately placed pin its
   * own origin.
   */
  /**
   * Pin spots numbered in order by row from left to right as seen by the
   * bowler.
   */
  export const PINS: readonly Pin[] = [
    "pin1",
    "pin2",
    "pin3",
    "pin4",
    "pin5",
    "pin6",
    "pin7",
    "pin8",
    "pin9",
    "pin10",
  ];

  /**
   * One pin spot's id, `pin1` the headpin 60 ft past the foul line through
   * `pin10`, the last row's right end as the bowler sees it.
   */
  export type Pin =
    | "pin1"
    | "pin2"
    | "pin3"
    | "pin4"
    | "pin5"
    | "pin6"
    | "pin7"
    | "pin8"
    | "pin9"
    | "pin10";

  /**
   * The affordance ids, each frame unrotated with `+Y` up unless stated:
   *
   * - `approach`: the 15 ft approach floor behind the foul line, centred at its
   *   middle on `-Z`; it spans the lane and both gutters along `X`.
   * - `lane`: the lane's top at floor level, centred at its middle on `+Z`; it
   *   spans the lane's `width` along `X` and its length from the foul line to
   *   the pit along `Z`.
   * - `leftGutter`, `rightGutter`: the gutters' floors on `+X` and `-X`, the
   *   bowler's left and right, 0.11 m below the lane and 9.25 in wide, running
   *   the lane's length.
   * - `foulLine`: the foul line's middle at the model's origin, a socket whose
   *   `+Y` points down the lane along `+Z` and whose `+X` runs along the line;
   *   a bowler's slide stops behind it.
   * - `pin1` to `pin10`: the ten pin spots on the lane's top in the standard
   *   triangle 12 in apart, a socket each a pin stands on, numbered by row from
   *   the headpin and, in each row, from the bowler's left to right.
   */
  export type Affordance =
    | "approach"
    | "lane"
    | "leftGutter"
    | "rightGutter"
    | "foulLine"
    | Pin;

  /** Parameters accepted by this producer. */
  export interface IParams {
    /** Optional lane id; `bowlingLane` when absent. */
    id?: string;
  }
}
