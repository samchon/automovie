import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSkiData } from "../internal/wearable-geometry/AutoMovieArchetypeSkiData";

/** Constructs the ski archetype from its recipe. */
export namespace AutoMovieArchetypeSki {
  /**
   * An alpine ski lying flat on the snow, its tip toward `-Z`.
   *
   * Its length is one of LINE Blend's four, given or drawn from the seed, and
   * its outline is LINE Blend's shape at that length, as a forebody from the
   * tip's width to the waist's and an afterbody from the waist's to the tail's,
   * at the thickness Rossignol's patent claims for an alpine ski's middle.
   * `stance` marks the top under the boot. `base` marks the underside at the
   * stance with the two local edge positions, for a staged snow contact. The
   * binding is represented by its stance anchor.
   *
   * @param params The length LINE lists and any dimension the author fixes.
   * @param seed The seed that draws the length when it is not given and every
   *   dimension left free inside its band; absent, the first length and the
   *   middle of each band.
   * @returns The ski.
   * @throws {AutoMovieArchetypeRefusal} For a length LINE does not list or a
   *   fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeSki.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSki.Affordance,
    AutoMovieArchetypeSki.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSki.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSki.Dimension>(
        "ski",
        AutoMovieArchetypeSki.UNITS,
        seed,
        params,
      );
    const length: ICreateLength = draw.model<AutoMovieArchetypeSki.Length>(
      "size",
      params.size,
      AutoMovieArchetypeSki.LENGTHS,
    );
    const d: Partial<Record<AutoMovieArchetypeSki.Dimension, number>> = {
      ...draw.dimensions(AutoMovieArchetypeSki.BANDS),
      ...length.figures,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeSki.Affordance,
      AutoMovieArchetypeSki.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name: `ski ${length.name}`,
      draw,
    });
    const half: number = d.length! / 2;
    const thick: number = d.thickness!;
    const contactWidth: number = (WIDTH.waist + WIDTH.tail) / 2;
    const contactLength: number = 2 * Math.min(STANCE, half - STANCE);
    builder.box(
      "forebody",
      AutoMovieEngineVector3.create((WIDTH.tip + WIDTH.waist) / 2, thick, half),
      AutoMovieEngineVector3.create(0, thick / 2, -half / 2),
      { color: "#d6202b" },
    );
    builder.box(
      "afterbody",
      AutoMovieEngineVector3.create(contactWidth, thick, half),
      AutoMovieEngineVector3.create(0, thick / 2, half / 2),
      { color: "#d6202b" },
    );
    builder.affordance({
      id: "stance",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, thick, STANCE),
      ),
      extent: null,
      width: WIDTH.waist,
    });
    builder.affordance({
      id: "base",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, STANCE),
      ),
      extent: null,
      width: contactWidth,
      depth: contactLength,
    });
    for (const [id, sign] of [
      ["leftEdge", 1],
      ["rightEdge", -1],
    ] as const)
      builder.affordance({
        id,
        kind: "ledge",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create((sign * contactWidth) / 2, 0, STANCE),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(0, 0, -sign),
        ),
        extent: null,
        length: contactLength,
      });
    return builder.build(d.mass!);
  }

  /**
   * The affordance ids, all at the stance, 20 mm behind the ski's centre:
   *
   * - `stance`: the ski's top under the boot, where the binding holds the boot,
   *   an unrotated surface frame with `+Y` up, 98 mm wide, the waist's width.
   * - `base`: the running surface under the stance at snow level, an unrotated
   *   frame with `+Y` up, 109 mm wide (the afterbody's width) along `X` and 40
   *   mm long along `Z`, a staged snow contact.
   * - `leftEdge`, `rightEdge`: the base's two side edges on `+X` and `-X`, each a
   *   ledge 40 mm long with `+Y` up and `+X` along the edge, toward the tip on
   *   the left edge and toward the tail on the right; a turning skier sets the
   *   ski on one of them.
   */
  export type Affordance = "stance" | "base" | "leftEdge" | "rightEdge";

  /**
   * The free dimensions:
   *
   * - `length`: the ski, metres, its picked length's.
   * - `thickness`: its middle, metres.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "thickness" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    thickness: "m",
    mass: "kg",
  };

  /** LINE Blend's lengths. */
  export type Length = "163cm" | "169cm" | "175cm" | "180cm";

  /** Each length LINE Blend lists, metres, the default first. */
  export const LENGTHS: Readonly<
    Record<Length, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "163cm": { length: 163 * AutoMovieArchetypeUnits.CENTIMETRE },
    "169cm": { length: 169 * AutoMovieArchetypeUnits.CENTIMETRE },
    "175cm": { length: 175 * AutoMovieArchetypeUnits.CENTIMETRE },
    "180cm": { length: 180 * AutoMovieArchetypeUnits.CENTIMETRE },
  };

  /**
   * The parameters: the length, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "length">, number>
  > {
    /** LINE Blend's size, which sets `length`; drawn from the seed when absent. */
    size?: Length;

    /** The model's id, unique in a scene; `ski` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Record<Exclude<Dimension, "length">, IAutoMovieArchetypeBand>
  > = {
    thickness: AutoMovieArchetypeBand.metres(
      0.015,
      0.03,
      AutoMovieArchetypeSkiData.ROSSIGNOL,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.84,
      1.84,
      `${AutoMovieArchetypeSkiData.LINE}: 1840 g at 175 cm, the model takes it for every length`,
    ),
  };

  interface ICreateLength {
    name: AutoMovieArchetypeSki.Length | undefined;
    figures: Readonly<Partial<Record<AutoMovieArchetypeSki.Dimension, number>>>;
  }
}

/*
 * The shape's widths, metres: LINE Blend's 129 mm tip, 98 mm waist and 120 mm
 * tail.
 */
const WIDTH: Readonly<IWidth> = {
  tip: 0.129,
  waist: 0.098,
  tail: 0.12,
};

/*
 * How far the stance lies behind the ski's centre, metres: LINE Blend's 20 mm.
 */
const STANCE: number = 0.02;

interface IWidth {
  tip: number;
  waist: number;
  tail: number;
}
