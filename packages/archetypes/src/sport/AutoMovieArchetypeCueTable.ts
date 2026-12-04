import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeCueTableData } from "../internal/sport-implements/AutoMovieArchetypeCueTableData";

/** Canonical producer and authoring contract for CueTable. */
export namespace AutoMovieArchetypeCueTable {
  /**
   * A 9 ft pool table: its bed, the cushions' nose line round it and the rails
   * outside.
   *
   * The table stands on the floor at the origin, its length along `Z` and its
   * width along `X`. `bed` is the playing surface and the four named rail sites
   * lie on the cushion noses. The left and right sites mark their head-side
   * sections. The four corner and two side pockets have open mouths in the rail
   * and bed and a named target at each mouth. Pocket shelves, liners and
   * returns use a coarse open recess.
   *
   * @param params Any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The table.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeCueTable.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeCueTable.Affordance,
    AutoMovieArchetypeCueTable.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeCueTable.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeCueTable.Dimension>(
        "cueTable",
        AutoMovieArchetypeCueTable.UNITS,
        seed,
        params,
      );
    const d: Record<AutoMovieArchetypeCueTable.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeCueTable.BANDS);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeCueTable.Affordance,
      AutoMovieArchetypeCueTable.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "wood",
      id: params.id,
      name: "pool table",
      draw,
    });
    const width: number = d.width;
    const length: number = d.length;
    const bed: number = d.height;
    const nose: number = bed + d.nose * AutoMovieArchetypeCueTableData.BALL;
    const rail: number = d.rail;
    const corner: number =
      AutoMovieArchetypeCueTableData.MOUTH.corner / Math.SQRT2;

    // The cabinet's top 9 cm below the bed is authored; no rule states it.
    const drop: number = 0.09;
    const tray: number = bed - drop;
    const edge: number = length / 2 - corner;
    const sideSpan: number =
      edge - AutoMovieArchetypeCueTableData.MOUTH.side / 2;
    const sideCenter: number =
      (edge + AutoMovieArchetypeCueTableData.MOUTH.side / 2) / 2;
    builder.box(
      "cabinet",
      AutoMovieEngineVector3.create(width + 2 * rail, tray, length + 2 * rail),
      AutoMovieEngineVector3.create(0, tray / 2, 0),
      { color: "#28352b" },
    );
    builder.box(
      "bed-center",
      AutoMovieEngineVector3.create(width - 2 * corner, drop, length),
      AutoMovieEngineVector3.create(0, bed - drop / 2, 0),
      { color: "#3b6e3b" },
    );
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        builder.box(
          `bed-side-${sx}-${sz}`,
          AutoMovieEngineVector3.create(corner, drop, sideSpan),
          AutoMovieEngineVector3.create(
            (sx * (width - corner)) / 2,
            bed - drop / 2,
            sz * sideCenter,
          ),
          { color: "#3b6e3b" },
        );
        const railId: string = sx === 1 ? "rail-left" : "rail-right";
        builder.box(
          sz === -1 ? railId : `${railId}-foot`,
          AutoMovieEngineVector3.create(rail, nose - tray, sideSpan),
          AutoMovieEngineVector3.create(
            (sx * (width + rail)) / 2,
            (nose + tray) / 2,
            sz * sideCenter,
          ),
          { color: "#5a3a22" },
        );
      }
    for (const sz of [-1, 1])
      builder.box(
        sz === -1 ? "rail-head" : "rail-foot",
        AutoMovieEngineVector3.create(width - 2 * corner, nose - tray, rail),
        AutoMovieEngineVector3.create(
          0,
          (nose + tray) / 2,
          (sz * (length + rail)) / 2,
        ),
        { color: "#5a3a22" },
      );

    for (const [id, x, z] of [
      ["headLeftPocket", (width - corner) / 2, -(length - corner) / 2],
      ["headRightPocket", -(width - corner) / 2, -(length - corner) / 2],
      ["leftPocket", width / 2, 0],
      ["rightPocket", -width / 2, 0],
      ["footLeftPocket", (width - corner) / 2, (length - corner) / 2],
      ["footRightPocket", -(width - corner) / 2, (length - corner) / 2],
    ] as const)
      builder.affordance({
        id,
        kind: "socket",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(x, bed, z),
        ),
        extent: null,
      });
    builder.affordance({
      id: "bed",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, bed, 0),
      ),
      extent: null,
      width,
      depth: length,
    });
    for (const [id, x, z, center, span] of [
      ["leftRail", 1, 0, -sideCenter, sideSpan],
      ["rightRail", -1, 0, -sideCenter, sideSpan],
      ["headRail", 0, -1, -length / 2, width - 2 * corner],
      ["footRail", 0, 1, length / 2, width - 2 * corner],
    ] as const)
      builder.affordance({
        id,
        kind: "ledge",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create((x * width) / 2, nose, center),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(z, 0, -x),
        ),
        extent: null,
        length: span,
      });
    return builder.build(d.mass);
  }
  /**
   * The affordance ids:
   *
   * - `bed`: the playing surface at `height` above the floor, an unrotated frame
   *   at its centre with `+Y` up; it is `width` along `X` and `length` along
   *   `Z`.
   * - `headRail`, `footRail`, `leftRail`, `rightRail`: the cushions' nose lines
   *   on `-Z`, `+Z`, `+X` and `-X`, at the nose's height above the bed. Each is
   *   a ledge with `+Y` up, `+X` along the cushion and `+Z` out from the bed,
   *   where a hand bridges or a player leans. The head and foot sites run the
   *   cushion between the corner pockets; the side sites run only the section
   *   between the head's corner pocket and the side pocket.
   * - `headLeftPocket`, `headRightPocket`: the corner pockets' mouth centres at
   *   the head end on `+X` and `-X`.
   * - `leftPocket`, `rightPocket`: the side pockets' mouth centres at the long
   *   cushions' middles on `+X` and `-X`.
   * - `footLeftPocket`, `footRightPocket`: the corner pockets' mouth centres at
   *   the foot end on `+X` and `-X`.
   *
   * Every pocket is an unrotated socket frame at the bed's height, the target a
   * shot sends a ball to.
   */
  export type Affordance =
    | "bed"
    | "headRail"
    | "footRail"
    | "leftRail"
    | "rightRail"
    | "headLeftPocket"
    | "headRightPocket"
    | "leftPocket"
    | "rightPocket"
    | "footLeftPocket"
    | "footRightPocket";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `length`: the playing surface.
   * - `height`: the bed above the floor.
   * - `nose`: the cushion's nose above the bed, as a share of the ball's
   *   diameter.
   * - `rail`: a rail's width with its cushion.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "length"
    | "height"
    | "nose"
    | "rail"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    length: "m",
    height: "m",
    nose: "",
    rail: "m",
    mass: "kg",
  };

  /** The parameters: any free dimension fixed to a value inside its band. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `cueTable` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    width: AutoMovieArchetypeBand.metres(
      50 * AutoMovieArchetypeUnits.INCH,
      50.125 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeCueTableData.WPA,
    ),
    length: AutoMovieArchetypeBand.metres(
      100 * AutoMovieArchetypeUnits.INCH,
      100.125 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeCueTableData.WPA,
    ),
    height: AutoMovieArchetypeBand.metres(
      29.25 * AutoMovieArchetypeUnits.INCH,
      31 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeCueTableData.WPA,
    ),
    nose: AutoMovieArchetypeBand.of(
      "",
      0.625,
      0.645,
      AutoMovieArchetypeCueTableData.WPA,
    ),
    rail: AutoMovieArchetypeBand.metres(
      4 * AutoMovieArchetypeUnits.INCH,
      7.5 * AutoMovieArchetypeUnits.INCH,
      AutoMovieArchetypeCueTableData.WPA,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      300,
      450,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };
}
