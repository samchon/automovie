import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { StreetFixtureDraw } from "../internal/street-fixtures/StreetFixtureDraw";

/** Public operations for Auto Movie Archetype Fire Hydrant. */
export namespace AutoMovieArchetypeFireHydrant {
  /**
   * A ground-standing hydrant with one pumper and two hose socket frames, plus
   * its operating nut.
   *
   * The pumper points toward +Z and the hose sockets toward each side. All
   * three sockets sit on their corresponding nozzle faces. The lowest point of
   * the fixture stands on Y = 0.
   *
   * @param params The scene identifier and any dimensions to fix inside their
   *   bands.
   * @param seed The seed for the draws the author leaves open.
   * @returns The fixed model with its typed contacts.
   * @throws {AutoMovieArchetypeRefusal} If a supplied override lies outside the
   *   selected profile.
   */
  export function create(
    params: AutoMovieArchetypeFireHydrant.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeFireHydrant.Affordance,
    AutoMovieArchetypeFireHydrant.Dimension
  > {
    const {
      builder,
      d,
    }: StreetFixtureDraw.IFixture<AutoMovieArchetypeFireHydrant.Affordance> =
      StreetFixtureDraw.begin(
        "hydrant",
        "fire hydrant",
        "composite",
        params,
        seed,
        "metal",
      );
    const height: number = d.height!;
    const radius: number = d.diameter! / 2;
    const y: number = d.nozzleHeight!;
    const red: string = "#c8102e";
    builder.rod(
      "barrel",
      radius,
      AutoMovieEngineVector3.create(0, 0, 0),
      AutoMovieEngineVector3.create(0, height - HYDRANT.nut, 0),
      {
        color: red,
      },
    );
    builder.rod(
      "nut",
      HYDRANT.nut / 2,
      AutoMovieEngineVector3.create(0, height - HYDRANT.nut, 0),
      AutoMovieEngineVector3.create(0, height, 0),
      { color: "#8a8d91" },
    );
    const out: number = d.pumperReach!;
    const hose: number = d.hoseReach!;
    builder.rod(
      "pumper",
      HYDRANT.pumper / 2,
      AutoMovieEngineVector3.create(0, y, 0),
      AutoMovieEngineVector3.create(0, y, out),
      {
        color: red,
      },
    );
    for (const [id, sign] of [
      ["hose-left", 1],
      ["hose-right", -1],
    ] as const)
      builder.rod(
        id,
        HYDRANT.hose / 2,
        AutoMovieEngineVector3.create(0, y, 0),
        AutoMovieEngineVector3.create(sign * hose, y, 0),
        {
          color: red,
        },
      );
    builder.affordance({
      id: "pumper",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, y, out),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    for (const [id, sign] of [
      ["hoseLeft", 1],
      ["hoseRight", -1],
    ] as const)
      builder.affordance({
        id,
        kind: "socket",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(sign * hose, y, 0),
          AutoMovieEngineVector3.create(sign, 0, 0),
          AutoMovieEngineVector3.create(0, 0, 1),
        ),
        extent: null,
      });
    builder.affordance({
      id: "nut",
      kind: "knob",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, 0),
      ),
      extent: null,
    });
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids. The outlets stand at the nozzles' height
   * (`nozzleHeight`), and each outlet is a socket a hose couples onto, its `+Y`
   * pointing out of the opening:
   *
   * - `pumper`: the large pumper outlet's mouth on `+Z`, `pumperReach` out from
   *   the barrel's axis.
   * - `hoseLeft`, `hoseRight`: the two hose outlets' mouths on `+X` and `-X`,
   *   `hoseReach` out from the axis.
   * - `nut`: the operating nut's top at `height`, an unrotated knob frame with
   *   `+Y` up that a hydrant wrench turns to open the valve.
   */
  export type Affordance = "hoseLeft" | "hoseRight" | "nut" | "pumper";

  /** The dimensions the author may fix inside the producer's bands. */
  export type Dimension =
    | "diameter"
    | "height"
    | "hoseReach"
    | "mass"
    | "nozzleHeight"
    | "pumperReach";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;
  }
}

/*
 * The shape of HYDRANT.
 */
interface IHydrant {
  /*
   * The `pumper` entry.
   */
  pumper: number;

  /*
   * The `hose` entry.
   */
  hose: number;

  /*
   * The `nut` entry.
   */
  nut: number;
}

/*
 * The Mueller hydrant's nozzle bores, metres: the 4 1/2 in pumper and the 2 1/2
 * in hose nozzles; its 1 1/2 in operating nut.
 */
const HYDRANT: Readonly<IHydrant> = {
  pumper: 4.5 * AutoMovieArchetypeUnits.INCH,
  hose: 2.5 * AutoMovieArchetypeUnits.INCH,
  nut: 1.5 * AutoMovieArchetypeUnits.INCH,
};
