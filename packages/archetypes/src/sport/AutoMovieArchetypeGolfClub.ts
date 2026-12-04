import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { GolfClubRecipe } from "../internal/sport-implements/GolfClubRecipe";

/** Public operations for Auto Movie Archetype Golf Club. */
export namespace AutoMovieArchetypeGolfClub {
  /**
   * The kinds:
   *
   * - `driver`: a driver.
   * - `iron`: a mid iron, a 7-iron.
   * - `putter`: a putter.
   */
  export type Kind = "driver" | "iron" | "putter";

  /**
   * The affordance ids:
   *
   * - `grip`: the grip, taken from `-Z`, its length along the shaft.
   * - `face`: the striking face toward `+Z`, its `+X` toward the toe.
   * - `head`: the head's centre, its `+Y` down the shaft's line out of the club.
   */
  export type Affordance = "grip" | "face" | "head";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the sole to the grip's end.
   * - `headWidth`: the head from heel to toe.
   * - `headDepth`: the head from the face to the back.
   * - `gripDiameter`: the grip's.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "headWidth"
    | "headDepth"
    | "gripDiameter"
    | "mass";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which club. */
    kind: Kind;

    /** The model's id, unique in a scene; `golfClub` when absent. */
    id?: string;
  }

  /**
   * A golf club: a driver, an iron or a putter.
   *
   * It stands on its head's sole at the origin, the shaft straight up along
   * `+Y` to the grip's end, the head's toe toward `+X` and its face toward
   * `+Z`. `grip` is the grip both hands close on; `face` the striking face, its
   * `+Y` out of it; `head` the head's centre, its `+Y` running out of the club
   * down the shaft's line: a swing carries `head` through the ball as its
   * working point (`tip`) with `face` leading as its edge (`edge`).
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The club.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeGolfClub.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeGolfClub.Affordance,
    AutoMovieArchetypeGolfClub.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGolfClub.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGolfClub.Dimension>(
      "golfClub",
      GolfClubRecipe.UNITS,
      seed,
      params,
    );
    const kind: AutoMovieArchetypeGolfClub.Kind = params.kind;
    const d: Record<AutoMovieArchetypeGolfClub.Dimension, number> =
    draw.dimensions(GolfClubRecipe.BANDS[kind]);
    const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeGolfClub.Affordance,
    AutoMovieArchetypeGolfClub.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name: kind,
    draw,
  });
    const high: number = GolfClubRecipe.HEAD_HEIGHT[kind];
    builder.box(
      "head",
      AutoMovieEngineVector3.create(d.headWidth, high, d.headDepth),
      AutoMovieEngineVector3.create(d.headWidth / 2, high / 2, 0),
      { color: kind === "driver" ? "#2c2f33" : "#b8bcc2", density: 2 },
    );
    builder.rod(
    "shaft",
    GolfClubRecipe.SHAFT / 2,
    AutoMovieEngineVector3.create(0, high, 0),
    AutoMovieEngineVector3.create(0, d.length - GolfClubRecipe.GRIP_LENGTH, 0),
    { color: "#8a8d91" },
  );
    builder.rod(
    "grip",
    d.gripDiameter / 2,
    AutoMovieEngineVector3.create(0, d.length - GolfClubRecipe.GRIP_LENGTH, 0),
    AutoMovieEngineVector3.create(0, d.length, 0),
    { color: "#1d1f22" },
  );
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          0,
          d.length - GolfClubRecipe.GRIP_LENGTH / 2,
          0,
        ),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "two-hand",
      aperture: d.gripDiameter,
      length: GolfClubRecipe.GRIP_LENGTH,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(
          d.headWidth / 2,
          high / 2,
          d.headDepth / 2,
        ),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: d.headWidth,
    });
    builder.affordance({
      id: "head",
      kind: "surface",
      direction: "along",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(d.headWidth / 2, high / 2, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = GolfClubRecipe.KINDS;

  /**
   * The head's height from the sole to the crown, metres, by kind: estimates
   * under the rules' 2.8 in for a wood.
   */
  export const HEAD_HEIGHT: Readonly<Record<Kind, number>> =
    GolfClubRecipe.HEAD_HEIGHT;

  /** The shaft's diameter, metres: an estimate. */
  export const SHAFT: number = GolfClubRecipe.SHAFT;

  /** The grip's length, metres: a common 10.5 in grip, an estimate. */
  export const GRIP_LENGTH: number = GolfClubRecipe.GRIP_LENGTH;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = GolfClubRecipe.UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = GolfClubRecipe.BANDS;
}
