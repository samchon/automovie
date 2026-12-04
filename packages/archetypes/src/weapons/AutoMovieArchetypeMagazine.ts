import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeMagazineData } from "../internal/stage-mechanisms/AutoMovieArchetypeMagazineData";

/** Constructs the magazine archetype from its recipe. */
export namespace AutoMovieArchetypeMagazine {
  /**
   * A detachable box magazine: a pistol's or a rifle's.
   *
   * It stands on its base plate at the origin, its feed lips up along `+Y` and
   * its front, where the rounds' noses point, toward `+Z`. `feed` is the top,
   * facing up, the end that leads into the gun's magazine well. `base` is the
   * base plate's underside, facing down: the palm strikes it to seat the
   * magazine, and the magazine is seated when its `base` coincides with the
   * gun's `magazine` socket, the well's mouth facing down out of the grip
   * (`AutoMovieArchetypeHandgun`), so the body stands up inside the well.
   * `grip` is the body a hand closes round, taken from the `-X` side. A rifle's
   * magazine is drawn straight; its curve is not modelled.
   *
   * @param params The kind, whether it is loaded and any dimension the author
   *   fixes.
   * @param seed The seed that draws every dimension left free inside its band;
   *   absent, each takes the middle of its band.
   * @returns The magazine.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeMagazine.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeMagazine.Affordance,
    AutoMovieArchetypeMagazine.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMagazine.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeMagazine.Dimension>(
        "magazine",
        AutoMovieArchetypeMagazine.UNITS,
        seed,
        params,
      );
    const kind: AutoMovieArchetypeMagazine.Kind = params.kind;
    const d: Record<AutoMovieArchetypeMagazine.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeMagazine.BANDS[kind]);
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeMagazine.Affordance,
      AutoMovieArchetypeMagazine.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name: `${kind} magazine`,
      draw,
    });
    builder.box(
      "body",
      AutoMovieEngineVector3.create(d.width, d.length, d.depth),
      AutoMovieEngineVector3.create(0, d.length / 2, 0),
      {
        color: "#2c2f33",
      },
    );
    builder.affordance({
      id: "feed",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, d.length, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, d.length / 2, 0),
        AutoMovieEngineVector3.create(-1, 0, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      aperture: d.width,
      length: d.length,
    });
    builder.affordance({
      id: "base",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, 0, 0),
        AutoMovieEngineVector3.create(0, -1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: d.width,
      depth: d.depth,
    });
    return builder.build(
      d.mass +
        (params.loaded === true ? AutoMovieArchetypeMagazine.ROUNDS[kind] : 0),
    );
  }

  /**
   * The kinds:
   *
   * - `pistol`: a pistol's double-stack magazine.
   * - `rifle`: a rifle's 30-round magazine.
   */
  export type Kind = "pistol" | "rifle";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["pistol", "rifle"];

  /**
   * What a full magazine's rounds add, kilograms: the G17 Gen5's 945 less 708 g
   * with its 17 rounds (https://eu.glock.com/en/products/pistols/g17-gen5), and
   * the PMAG 30's 503 less 146 g.
   */
  export const ROUNDS: Readonly<Record<Kind, number>> = {
    pistol: 0.237,
    rifle: 0.357,
  };

  /**
   * The affordance ids:
   *
   * - `feed`: the top, facing up, which leads into the well.
   * - `grip`: the body, taken from `-X`.
   * - `base`: the base plate's underside, facing down; coincident with the gun's
   *   `magazine` socket when seated.
   */
  export type Affordance = "feed" | "grip" | "base";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: base plate to feed lips, along `Y`.
   * - `width`: across, along `X`.
   * - `depth`: front to back, along `Z`.
   * - `mass`: empty, kilograms.
   */
  export type Dimension = "length" | "width" | "depth" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    width: "m",
    depth: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, whether it is loaded, and any free dimension
   * fixed to a value inside its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which magazine. */
    kind: Kind;

    /**
     * Whether it is full, which adds its rounds' published mass; empty when
     * absent.
     */
    loaded?: boolean;

    /** The model's id, unique in a scene; `magazine` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<Dimension, IAutoMovieArchetypeBand>>>
  > = {
    pistol: {
      length: AutoMovieArchetypeBand.metres(
        0.12555,
        0.12555,
        AutoMovieArchetypeMagazineData.STRIKE,
      ),
      width: AutoMovieArchetypeBand.metres(
        0.0285,
        0.0285,
        AutoMovieArchetypeMagazineData.STRIKE,
      ),
      depth: AutoMovieArchetypeBand.metres(
        0.04188,
        0.04188,
        `${AutoMovieArchetypeMagazineData.STRIKE}; its 41.88 mm height is taken as front to back, the other two being the length and the double stack's width`,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1.4 * AutoMovieArchetypeUnits.OUNCE,
        1.4 * AutoMovieArchetypeUnits.OUNCE,
        AutoMovieArchetypeMagazineData.STRIKE,
      ),
    },
    rifle: {
      length: AutoMovieArchetypeBand.metres(
        7.5 * AutoMovieArchetypeUnits.INCH,
        7.5 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMagazineData.PMAG,
      ),
      width: AutoMovieArchetypeBand.metres(
        0.87 * AutoMovieArchetypeUnits.INCH,
        0.87 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMagazineData.PMAG,
      ),
      depth: AutoMovieArchetypeBand.metres(
        2.6 * AutoMovieArchetypeUnits.INCH,
        2.6 * AutoMovieArchetypeUnits.INCH,
        AutoMovieArchetypeMagazineData.PMAG,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        5 * AutoMovieArchetypeUnits.OUNCE,
        0.146,
        AutoMovieArchetypeMagazineData.PMAG,
      ),
    },
  };
}
