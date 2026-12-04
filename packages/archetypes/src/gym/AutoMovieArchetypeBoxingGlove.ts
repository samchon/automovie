import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeBoxingGloveData } from "../internal/training-apparatus/AutoMovieArchetypeBoxingGloveData";

/** Constructs the boxing glove archetype from its recipe. */
export namespace AutoMovieArchetypeBoxingGlove {
  /**
   * A boxing glove, lying on its palm with the fist toward `+Z` and the cuff
   * back along `-Z`.
   *
   * `wear` is the socket the hand goes into: the fist's hollow where the palm's
   * middle sits, `+Y` out of the cuff's mouth along `-Z`, the way the hand
   * comes in. `face` is the striking face, the knuckle end of the fist, `+Y`
   * out along `+Z`, the way a punch lands.
   *
   * @param params The glove's weight and any dimension the author fixes.
   * @param seed The seed that draws the weight when it is not given and every
   *   dimension left free inside its band; absent, the first weight and the
   *   middle of each band.
   * @returns The glove.
   * @throws {AutoMovieArchetypeRefusal} For a weight the rules do not set or a
   *   fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeBoxingGlove.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBoxingGlove.Affordance,
    AutoMovieArchetypeBoxingGlove.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoxingGlove.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoxingGlove.Dimension>(
        "boxingGlove",
        AutoMovieArchetypeBoxingGlove.UNITS,
        seed,
        params,
      );
    const weight: ICreateWeight =
      draw.model<AutoMovieArchetypeBoxingGlove.Weight>(
        "weight",
        params.weight,
        AutoMovieArchetypeBoxingGlove.WEIGHTS,
      );
    const d: Record<AutoMovieArchetypeBoxingGlove.Dimension, number> = {
      ...draw.dimensions(AutoMovieArchetypeBoxingGlove.BANDS),
      mass: weight.figures.mass!,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeBoxingGlove.Affordance,
      AutoMovieArchetypeBoxingGlove.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "soft",
      id: params.id,
      name: `boxing glove ${weight.name}`,
      draw,
    });
    builder.box(
      "fist",
      AutoMovieEngineVector3.create(d.width, d.height, d.length),
      AutoMovieEngineVector3.create(0, d.height / 2, d.length / 2),
      {
        color: "#b3262d",
      },
    );
    builder.box(
      "cuff",
      AutoMovieEngineVector3.create(
        d.width * AutoMovieArchetypeBoxingGlove.CUFF,
        d.height * AutoMovieArchetypeBoxingGlove.CUFF,
        d.cuff,
      ),
      AutoMovieEngineVector3.create(
        0,
        (d.height * AutoMovieArchetypeBoxingGlove.CUFF) / 2,
        -d.cuff / 2,
      ),
      { color: "#b3262d" },
    );
    builder.affordance({
      id: "wear",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, d.height / 2, d.length / 2),
        AutoMovieEngineVector3.create(0, 0, -1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "face",
      kind: "surface",
      direction: "normal",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, d.height / 2, d.length),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      width: d.width,
      depth: d.height,
    });
    return builder.build(d.mass);
  }

  /**
   * The cuff's width and height as a share of the fist's, about three quarters
   * as IBA Appendix 11's side view draws it: a construction proportion read off
   * the figure, which places no contact.
   */
  export const CUFF: number = 0.75;

  /**
   * The affordance ids:
   *
   * - `wear`: the socket the hand goes into, `+Y` out of the cuff.
   * - `face`: the striking face at the knuckle end.
   */
  export type Affordance = "wear" | "face";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the fist from the cuff's seam to the knuckle end, along `Z`.
   * - `height`: the fist's, along `Y`.
   * - `width`: the fist's across, along `X`.
   * - `cuff`: the cuff's length behind the fist.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "height" | "width" | "cuff" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    height: "m",
    width: "m",
    cuff: "m",
    mass: "kg",
  };

  /** The glove weights the rules set. */
  export type Weight = "8oz" | "10oz" | "12oz";

  /**
   * Each weight's mass, kilograms, the default first: IBA rule 45.6, "8, 10 and
   * 12 oz gloves (227 to 340 g) by weight category".
   */
  export const WEIGHTS: Readonly<
    Record<Weight, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "8oz": { mass: 8 * AutoMovieArchetypeUnits.OUNCE },
    "10oz": { mass: 10 * AutoMovieArchetypeUnits.OUNCE },
    "12oz": { mass: 12 * AutoMovieArchetypeUnits.OUNCE },
  };

  /**
   * The parameters: the weight, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "mass">, number>
  > {
    /** The glove's weight; drawn from the seed when absent. */
    weight?: Weight;

    /** The model's id, unique in a scene; `boxingGlove` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Record<Exclude<Dimension, "mass">, IAutoMovieArchetypeBand>
  > = {
    length: AutoMovieArchetypeBand.metres(
      0.2,
      0.2,
      `${AutoMovieArchetypeBoxingGloveData.IBA}, Appendix 11: the glove 20 cm long`,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.14,
      0.16,
      `${AutoMovieArchetypeBoxingGloveData.IBA}, Appendix 11: 14 to 16 cm`,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.125,
      0.135,
      "Iron Body Fitness 12 oz training glove, 12.5 cm high and 13.5 cm deep, as a search result gives the retailer's listing; not read",
      true,
    ),
    cuff: AutoMovieArchetypeBand.metres(
      0.08,
      0.1,
      `${AutoMovieArchetypeBoxingGloveData.IBA}, Appendix 11: the cuff 8 to 10 cm`,
    ),
  };

  interface ICreateWeight {
    name: AutoMovieArchetypeBoxingGlove.Weight | undefined;
    figures: Readonly<
      Partial<Record<AutoMovieArchetypeBoxingGlove.Dimension, number>>
    >;
  }
}
