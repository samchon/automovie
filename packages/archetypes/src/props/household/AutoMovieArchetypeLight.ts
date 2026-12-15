import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { LIGHT_BANDS } from "../../internal/practical-lighting/LIGHT_BANDS";
import { LIGHT_BASE } from "../../internal/practical-lighting/LIGHT_BASE";
import { LIGHT_CORD } from "../../internal/practical-lighting/LIGHT_CORD";
import { LIGHT_GLOBE_TOP } from "../../internal/practical-lighting/LIGHT_GLOBE_TOP";
import { LIGHT_LANTERN_ESTIMATES } from "../../internal/practical-lighting/LIGHT_LANTERN_ESTIMATES";
import { LIGHT_SHADE_MASS } from "../../internal/practical-lighting/LIGHT_SHADE_MASS";
import { LIGHT_STEM } from "../../internal/practical-lighting/LIGHT_STEM";
import { LIGHT_UNITS } from "../../internal/practical-lighting/LIGHT_UNITS";
import { createLightArchetype } from "../../internal/seeded-parameters/createLightArchetype";
import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";
import { AutoMovieArchetypeFireTorch } from "../equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeLantern } from "../equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

/** Replays saved practical-light recipes as props with local emitter sockets. */
export namespace AutoMovieArchetypeLight {
  /**
   * Build the selected practical-light prop from a saved recipe.
   *
   * @param params Saved kind, optional scene ID and applicable finite
   *   dimensions in metres or kilograms. The ID defaults to `light`.
   * @param seed Numeric seed for omitted measurements. Omit it to use the
   *   recorded band defaults.
   * @returns The admitted model or independent authored input findings.applicable holding or mounting contacts.

   */
  export function create(
    params: AutoMovieArchetypeLight.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeLight.Affordance,
    AutoMovieArchetypeLight.Dimension
  > {
    return createLightArchetype(params, seed);
  }

  /** Signatures of the named constructors selected by the six saved kinds. */
  export interface IProducers {
    /** The upright taper constructor with a wick socket. */
    candle: (
      params?: AutoMovieArchetypeCandle.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeCandle.Affordance,
      AutoMovieArchetypeCandle.Dimension
    >;

    /** The period scene torch constructor with an upward head socket. */
    fireTorch: (
      params?: AutoMovieArchetypeFireTorch.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeFireTorch.Affordance,
      AutoMovieArchetypeFireTorch.Dimension
    >;

    /** The ceiling-mounted pendant constructor. */
    pendant: (
      params?: AutoMovieArchetypePendantLamp.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypePendantLamp.Affordance,
      AutoMovieArchetypePendantLamp.Dimension
    >;

    /** The standing lamp constructor used with `kind: "tableLamp"`. */
    tableLamp: (
      params: AutoMovieArchetypeStandingLamp.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeStandingLamp.Affordance,
      AutoMovieArchetypeStandingLamp.Dimension
    >;

    /** The standing lamp constructor used with `kind: "floorLamp"`. */
    floorLamp: (
      params: AutoMovieArchetypeStandingLamp.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeStandingLamp.Affordance,
      AutoMovieArchetypeStandingLamp.Dimension
    >;

    /** The raised-bail lantern constructor. */
    lantern: (
      params?: AutoMovieArchetypeLantern.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeLantern.Affordance,
      AutoMovieArchetypeLantern.Dimension
    >;
  }

  /** Named factory lookup for each admitted saved kind. */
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

  /** The six saved practical-light choices in gallery order. */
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

  /**
   * Provisionally sets a burner height of 0.09 metres, bail wire diameter of
   * 0.003 metres and globe opacity of 0.15. The blended globe leaves a staged
   * emitter visible through the glass.
   */
  export const LANTERN_ESTIMATES: Readonly<ILanternEstimates> =
    LIGHT_LANTERN_ESTIMATES;

  /** Authored pendant cord radius, 0.003 metres. */
  export const CORD: number = LIGHT_CORD;

  /** Standing lamp base plate thickness as 0.1 times the base diameter. */
  export const BASE: number = LIGHT_BASE;

  /** Standing lamp stem radius as 0.04 times the base diameter. */
  export const STEM: number = LIGHT_STEM;

  /**
   * Shade masses in kilograms for the RINGSTA table and floor forms. The
   * respective 0.19 and 0.49 kilogram values set the shade's share of the
   * standing model's total mass.
   */
  export const SHADE_MASS: Readonly<
    Record<AutoMovieArchetypeStandingLamp.Kind, number>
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
   * - Lantern `overall`, `base` and `bail` measure body height, base diameter and
   *   raised-bail height. Its shade values describe the globe.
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
    | "mass";

  /** Common units for the saved practical-light measurement tables. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = LIGHT_UNITS;

  /** Saved kind, optional scene ID and measurements admitted by that form. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Selects the construction and applicable physical measurement bands. */
    kind: Kind;

    /** Scene object ID, defaulting to `light`. */
    id?: string;
  }

  /**
   * Applicable finite measurements for candle, torch, pendant, standing forms
   * and lantern.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = LIGHT_BANDS;

  /** A lantern's estimated fittings, the shape of `LANTERN_ESTIMATES`. */
  export interface ILanternEstimates {
    /** The fount's burner height, metres. */
    fount: number;

    /** The bail wire's diameter, metres. */
    wire: number;

    /**
     * The blended globe's opacity, in [0, 1].
     *
     * @minimum 0
     * @maximum 1
     */
    globe: number;
  }
}
