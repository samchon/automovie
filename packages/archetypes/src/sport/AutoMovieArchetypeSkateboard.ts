import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeSkateboardData } from "../internal/wearable-geometry/AutoMovieArchetypeSkateboardData";

/** Constructs the skateboard archetype from its recipe. */
export namespace AutoMovieArchetypeSkateboard {
  /**
   * A skateboard standing on its wheels, its nose toward `-Z`.
   *
   * Its deck is one of the maker's two decks read, whole: the model given, or
   * one drawn from the seed, as thick as seven of the supplier's maple veneers,
   * the ply count the maker states. Each truck holds its axle the truck's read
   * height under the deck at the deck's wheelbase, and each axle carries two
   * wheels of the read diameter. `deck` is the deck's top and the stance
   * anchors sit above the axles. Each wheel has its lowest local line marked.
   * `tailStrike` marks the rear underside for comparing the board's pose to the
   * ground.
   *
   * @param params The deck and any dimension the author fixes.
   * @param seed The seed that draws the deck when it is not given and every
   *   dimension left free inside its band; absent, the first deck and the
   *   middle of each band.
   * @returns The skateboard.
   * @throws {AutoMovieArchetypeRefusal} For a deck the maker's pages do not
   *   list, or a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeSkateboard.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeSkateboard.Affordance,
    AutoMovieArchetypeSkateboard.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSkateboard.Dimension> =
      new AutoMovieArchetypeDrawSession<AutoMovieArchetypeSkateboard.Dimension>(
        "skateboard",
        AutoMovieArchetypeSkateboard.UNITS,
        seed,
        params,
      );
    const model: ICreateModel = draw.model<AutoMovieArchetypeSkateboard.Model>(
      "model",
      params.model,
      AutoMovieArchetypeSkateboard.MODELS,
    );
    const d: Record<AutoMovieArchetypeSkateboard.Dimension, number> = {
      ...draw.dimensions(AutoMovieArchetypeSkateboard.BANDS),
      width: model.figures.width!,
      length: model.figures.length!,
      wheelbase: model.figures.wheelbase!,
    };
    const builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeSkateboard.Affordance,
      AutoMovieArchetypeSkateboard.Dimension
    > = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "wood",
      id: params.id,
      name: `skateboard ${model.name}`,
      draw,
    });
    const width: number = d.width;
    const length: number = d.length;
    const base: number = d.wheelbase / 2;
    const radius: number = d.wheel / 2;
    const under: number = radius + d.truck;
    const top: number = under + d.thickness;
    builder.box(
      "deck",
      AutoMovieEngineVector3.create(width, d.thickness, length),
      AutoMovieEngineVector3.create(0, under + d.thickness / 2, 0),
      {
        color: "#c8a77a",
      },
    );
    for (const [end, sign] of [
      ["front", -1],
      ["back", 1],
    ] as const) {
      const z: number = sign * base;
      builder.box(
        `truck-${end}`,
        AutoMovieEngineVector3.create(
          width - 2 * ESTIMATES.wheel,
          d.truck,
          ESTIMATES.baseplate,
        ),
        AutoMovieEngineVector3.create(0, radius + d.truck / 2, z),
        { color: "#9aa1a8" },
      );
      for (const [side, x] of [
        ["left", 1],
        ["right", -1],
      ] as const) {
        builder.rod(
          `wheel-${end}-${side}`,
          radius,
          AutoMovieEngineVector3.create(
            x * (width / 2 - ESTIMATES.wheel),
            radius,
            z,
          ),
          AutoMovieEngineVector3.create(x * (width / 2), radius, z),
          { color: "#f2efe6" },
        );
        builder.affordance({
          id: `wheel-${end}-${side}`,
          kind: "ledge",
          frame: AutoMovieArchetypeFrame.upright(
            AutoMovieEngineVector3.create(
              x * (width / 2 - ESTIMATES.wheel / 2),
              0,
              z,
            ),
          ),
          extent: null,
          length: ESTIMATES.wheel,
        });
      }
      builder.affordance({
        id: end === "front" ? "frontStance" : "rearStance",
        kind: "surface",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, top, z),
        ),
        extent: null,
        width,
        depth: ESTIMATES.baseplate,
      });
    }
    builder.affordance({
      id: "deck",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, top, 0),
      ),
      extent: null,
      width,
      depth: length,
    });
    for (const [id, sign] of [
      ["nose", -1],
      ["tail", 1],
    ] as const)
      builder.affordance({
        id,
        kind: "ledge",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(0, top, (sign * length) / 2),
          AutoMovieEngineVector3.create(0, 1, 0),
          AutoMovieEngineVector3.create(sign, 0, 0),
        ),
        extent: null,
        length: width,
      });
    builder.affordance({
      id: "tailStrike",
      kind: "ledge",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, under, length / 2),
      ),
      extent: null,
      length: width,
    });
    // Leave a half-wheel diameter between the ball of the foot and the rear edge.
    builder.affordance({
      id: "tailStance",
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, top, length / 2 - radius),
      ),
      extent: null,
      width,
      depth: 2 * radius,
    });
    return builder.build(d.mass);
  }

  /**
   * The decks read, each named by its width by length in inches:
   *
   * - `7.75x31.75`: Powell Peralta's Kilian Martin Wolf 4, 7.75 by 31.75 in, with
   *   a 14 in wheelbase; the default.
   * - `8.5x33.5`: Powell Peralta's Chin Mask, 8.5 by 33.5 in, with a 15 in
   *   wheelbase.
   */
  export type Model = "7.75x31.75" | "8.5x33.5";

  /**
   * Each deck's width, length and wheelbase, metres, the default first: Powell
   * Peralta's 7.75 x 31.75 in with a 14 in wheelbase and 8.5 x 33.5 in with a
   * 15 in wheelbase (the pages `POWELL` gives).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    "7.75x31.75": {
      width: 7.75 * AutoMovieArchetypeUnits.INCH,
      length: 31.75 * AutoMovieArchetypeUnits.INCH,
      wheelbase: 14 * AutoMovieArchetypeUnits.INCH,
    },
    "8.5x33.5": {
      width: 8.5 * AutoMovieArchetypeUnits.INCH,
      length: 33.5 * AutoMovieArchetypeUnits.INCH,
      wheelbase: 15 * AutoMovieArchetypeUnits.INCH,
    },
  };

  /**
   * The affordance ids:
   *
   * - `deck`: the deck's top at its centre, an unrotated surface frame with `+Y`
   *   up, the deck's `width` along `X` and `length` along `Z`.
   * - `nose`, `tail`: the deck top's ends on `-Z` and `+Z`, ledges the deck's
   *   width long with `+Y` up, `+X` along the end and `+Z` out from the deck.
   * - `frontStance`, `rearStance`: the deck's top over the front (`-Z`) and back
   *   (`+Z`) axles, where a rider's feet stand while riding; each is the deck's
   *   width along `X` and 8 cm, a truck's baseplate, along `Z`.
   * - `tailStrike`: the deck's underside at its rear edge, a ledge along `X` with
   *   `+Y` up, used to compare the board's pitch with the ground when the tail
   *   is struck down.
   * - `tailStance`: the deck's top one wheel radius in from the rear edge, the
   *   rear foot's ball target for the pop; it is the deck's width along `X` and
   *   one wheel diameter along `Z`.
   * - `wheel-front-left`, `wheel-front-right`, `wheel-back-left`,
   *   `wheel-back-right`: each wheel's lowest line at rest, on the ground under
   *   its axle at the front (`-Z`) or back (`+Z`) and on `+X` (left) or `-X`
   *   (right). Each is a ledge with `+Y` up, 32 mm long along `X`, the wheel's
   *   width.
   */
  export type Affordance =
    | "deck"
    | "nose"
    | "tail"
    | "frontStance"
    | "rearStance"
    | "tailStrike"
    | "tailStance"
    | `wheel-${"front" | "back"}-${"left" | "right"}`;

  /**
   * The dimensions:
   *
   * - `width`, `length`, `wheelbase`: the deck's, metres, its model's.
   * - `thickness`: the deck, metres.
   * - `truck`: a truck's height from the deck's underside to the axle, metres.
   * - `wheel`: a wheel's diameter, metres.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "length"
    | "wheelbase"
    | "thickness"
    | "truck"
    | "wheel"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    width: "m",
    length: "m",
    wheelbase: "m",
    thickness: "m",
    truck: "m",
    wheel: "m",
    mass: "kg",
  };

  /** The free dimensions, each drawn from its band. */
  export type Free = Exclude<Dimension, "width" | "length" | "wheelbase">;

  /**
   * The parameters: the deck, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Free, number>> {
    /** Which deck; drawn from the seed when absent. */
    model?: Model;

    /** The model's id, unique in a scene; `skateboard` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Record<Free, IAutoMovieArchetypeBand>> = {
    thickness: AutoMovieArchetypeBand.metres(
      (7 / 16) * AutoMovieArchetypeUnits.INCH,
      (7 / 16) * AutoMovieArchetypeUnits.INCH,
      `${AutoMovieArchetypeSkateboardData.POWELL}: seven plies, each 1/16 in by ${AutoMovieArchetypeSkateboardData.VENEER}`,
    ),
    truck: AutoMovieArchetypeBand.metres(
      55 * AutoMovieArchetypeUnits.MILLIMETRE,
      55 * AutoMovieArchetypeUnits.MILLIMETRE,
      AutoMovieArchetypeSkateboardData.TRUCK,
    ),
    wheel: AutoMovieArchetypeBand.metres(
      52 * AutoMovieArchetypeUnits.MILLIMETRE,
      52 * AutoMovieArchetypeUnits.MILLIMETRE,
      AutoMovieArchetypeSkateboardData.WHEEL,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      3,
      4,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  };

  interface ICreateModel {
    name: AutoMovieArchetypeSkateboard.Model | undefined;
    figures: Readonly<
      Partial<Record<AutoMovieArchetypeSkateboard.Dimension, number>>
    >;
  }
}

/*
 * The construction sizes no source read gives, metres, each an estimate no act
 * reads and no band declares: `wheel`, a wheel's width; `baseplate`, a truck's
 * block along the deck.
 */
const ESTIMATES: Readonly<IEstimates> = {
  wheel: 0.032,
  baseplate: 0.08,
};

interface IEstimates {
  wheel: number;
  baseplate: number;
}
