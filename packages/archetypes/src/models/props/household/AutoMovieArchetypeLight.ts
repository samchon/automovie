import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LIGHT_BANDS } from "../../../internal/practical-lighting/LIGHT_BANDS";
import { LIGHT_BASE } from "../../../internal/practical-lighting/LIGHT_BASE";
import { LIGHT_CORD } from "../../../internal/practical-lighting/LIGHT_CORD";
import { LIGHT_GLOBE_TOP } from "../../../internal/practical-lighting/LIGHT_GLOBE_TOP";
import { LIGHT_SHADE_MASS } from "../../../internal/practical-lighting/LIGHT_SHADE_MASS";
import { LIGHT_STEM } from "../../../internal/practical-lighting/LIGHT_STEM";
import { LIGHT_UNITS } from "../../../internal/practical-lighting/LIGHT_UNITS";
import { createLightArchetype } from "../../../internal/practical-lighting/createLightArchetype";
import { AutoMovieArchetypeFireTorch } from "../equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeLantern } from "../equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

/** Declares practical-light props with local emitter sockets. */
export namespace AutoMovieArchetypeLight {
  /**
   * Declare the selected practical-light prop through its named producer.
   *
   * @param params Source location, selected kind, optional scene ID and
   *   applicable dimensions in metres or kilograms. The ID defaults to `light`.
   * @param seed Compiler seed for unresolved measurements.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeLight.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLight.Affordance,
    AutoMovieArchetypeLight.Dimension
  > {
    return createLightArchetype(params, seed);
  }

  /** Signatures of the named constructors selected by the six kinds. */
  export interface IProducers {
    /** The upright taper constructor with a wick socket. */
    candle: (
      params: AutoMovieArchetypeCandle.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCandle.Affordance,
      AutoMovieArchetypeCandle.Dimension
    >;

    /** The period scene torch constructor with an upward head socket. */
    fireTorch: (
      params: AutoMovieArchetypeFireTorch.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeFireTorch.Affordance,
      AutoMovieArchetypeFireTorch.Dimension
    >;

    /** The ceiling-mounted pendant constructor. */
    pendant: (
      params: AutoMovieArchetypePendantLamp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePendantLamp.Affordance,
      AutoMovieArchetypePendantLamp.Dimension
    >;

    /** The standing lamp constructor used with `kind: "tableLamp"`. */
    tableLamp: (
      params: AutoMovieArchetypeStandingLamp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStandingLamp.Affordance,
      AutoMovieArchetypeStandingLamp.Dimension
    >;

    /** The standing lamp constructor used with `kind: "floorLamp"`. */
    floorLamp: (
      params: AutoMovieArchetypeStandingLamp.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeStandingLamp.Affordance,
      AutoMovieArchetypeStandingLamp.Dimension
    >;

    /** The raised-bail lantern constructor. */
    lantern: (
      params: AutoMovieArchetypeLantern.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeLantern.Affordance,
      AutoMovieArchetypeLantern.Dimension
    >;
  }

  /** Named factory lookup for each admitted kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    get candle(): IProducers["candle"] {
      return AutoMovieArchetypeCandle.create;
    },
    get fireTorch(): IProducers["fireTorch"] {
      return AutoMovieArchetypeFireTorch.create;
    },
    get pendant(): IProducers["pendant"] {
      return AutoMovieArchetypePendantLamp.create;
    },
    get tableLamp(): IProducers["tableLamp"] {
      return AutoMovieArchetypeStandingLamp.create;
    },
    get floorLamp(): IProducers["floorLamp"] {
      return AutoMovieArchetypeStandingLamp.create;
    },
    get lantern(): IProducers["lantern"] {
      return AutoMovieArchetypeLantern.create;
    },
  };

  /**
   * The kinds of light, each built by its own producer:
   *
   * - `candle`: a candle, `AutoMovieArchetypeCandle`.
   * - `fireTorch`: a period scene torch, `AutoMovieArchetypeFireTorch`.
   * - `pendant`: a pendant lamp, `AutoMovieArchetypePendantLamp`.
   * - `tableLamp`, `floorLamp`: a standing table or floor lamp,
   *   `AutoMovieArchetypeStandingLamp`.
   * - `lantern`: a lantern with a raised bail, `AutoMovieArchetypeLantern`.
   */
  export type Kind =
    | "candle"
    | "fireTorch"
    | "pendant"
    | "tableLamp"
    | "floorLamp"
    | "lantern";

  /** The six practical-light choices in gallery order. */
  export const KINDS: readonly Kind[] = [
    "candle",
    "fireTorch",
    "pendant",
    "tableLamp",
    "floorLamp",
    "lantern",
  ];

  /** Dietz globe upper diameter in metres, converted from 2 3/8 inches. */
  export const GLOBE_TOP: number = LIGHT_GLOBE_TOP;

  /** Authored pendant cord radius, 0.003 metres. */
  export const CORD: number = LIGHT_CORD;

  /** Standing lamp base plate thickness as 0.1 times the base diameter. */
  export const BASE: number = LIGHT_BASE;

  /** Standing lamp stem radius as 0.04 times the base diameter. */
  export const STEM: number = LIGHT_STEM;

  /**
   * Sourced shade mass in kilograms for the RINGSTA floor form (0.49 kg net).
   * The table shade's net mass is not read at a primary source.
   */
  export const SHADE_MASS: Readonly<
    Partial<Record<AutoMovieArchetypeStandingLamp.Kind, number>>
  > = LIGHT_SHADE_MASS;

  /**
   * Holding `grip`, pendant or lantern mounting `hook` and `light` socket. The
   * socket points down on a pendant and up on the other kinds.
   */
  export type Affordance = "grip" | "hook" | "light";

  /**
   * Applicable geometry in metres and whole mass in kilograms.
   *
   * - Candle and torch length and shaft diameter describe the upright body.
   * - Torch `headDiameter` measures its wider head.
   * - Shade `height` and `shade` describe axial height and diameter.
   * - Pendant `cord` measures the length from its hook to the shade.
   * - Standing lamp `overall`, `stem` and `base` measure overall height, socket
   *   height and base diameter.
   * - Lantern `overall`, `base`, `bail`, `fount` and `wire` measure body
   *   height, base diameter, raised-bail height, fount height and bail wire
   *   diameter. Its shade values describe the globe.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "headDiameter"
    | "height"
    | "shade"
    | "cord"
    | "overall"
    | "stem"
    | "base"
    | "bail"
    | "fount"
    | "wire"
    | "mass";

  /** Common units for the practical-light measurement tables. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LIGHT_UNITS;

  /** Source location, selected kind, optional scene ID and required inputs. */
  export type IParams =
    | ({ kind: "candle" } & AutoMovieArchetypeCandle.IParams)
    | ({ kind: "fireTorch" } & AutoMovieArchetypeFireTorch.IParams)
    | ({ kind: "pendant" } & AutoMovieArchetypePendantLamp.IParams)
    | AutoMovieArchetypeStandingLamp.IParams
    | ({ kind: "lantern" } & AutoMovieArchetypeLantern.IParams);

  /**
   * Sourced measurement bands for pendant, standing forms and lantern.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = LIGHT_BANDS;
}
