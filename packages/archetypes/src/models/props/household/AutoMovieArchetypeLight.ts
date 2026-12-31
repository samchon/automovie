import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { LIGHT_BANDS } from "../../../internal/practical-lighting/LIGHT_BANDS";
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
  ): AutoMovieArchetypeLight.IDeclaration {
    return createLightArchetype(PRODUCERS, params, seed);
  }

  /**
   * A declaration of one selected light kind.
   *
   * Each kind keeps its own dimension set and affordance names, so the result is the
   * union of the six concrete producer declarations.
   */
  export type IDeclaration =
    | IAutoMovieModelDeclaration<
        AutoMovieArchetypeCandle.Affordance,
        AutoMovieArchetypeCandle.Dimension
      >
    | IAutoMovieModelDeclaration<
        AutoMovieArchetypeFireTorch.Affordance,
        AutoMovieArchetypeFireTorch.Dimension
      >
    | IAutoMovieModelDeclaration<
        AutoMovieArchetypePendantLamp.Affordance,
        AutoMovieArchetypePendantLamp.Dimension
      >
    | IAutoMovieModelDeclaration<
        AutoMovieArchetypeStandingLamp.Affordance,
        AutoMovieArchetypeStandingLamp.Dimension
      >
    | IAutoMovieModelDeclaration<
        AutoMovieArchetypeLantern.Affordance,
        AutoMovieArchetypeLantern.Dimension
      >;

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

  /** The six practical-light choices. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    candle: true,
    fireTorch: true,
    pendant: true,
    tableLamp: true,
    floorLamp: true,
    lantern: true,
  });

  /**
   * Where a pendant, standing lamp or lantern takes its sizes from: `published`
   * is one maker's product and `specimen` the author's own.
   */
  export type Size = "published" | "specimen";

  /**
   * Holding `grip`, pendant or lantern mounting `hook` and `light` socket. The
   * socket points down on a pendant and up on the other kinds. A pendant swings
   * to every side by its `swing`, and a lantern's `bail` folds and its `lift`
   * raises the globe.
   */
  export type Affordance =
    | "grip"
    | "hook"
    | "light"
    | "swing"
    | "bail"
    | "lift";

  /**
   * Applicable geometry in metres and whole mass in kilograms.
   *
   * - Candle and torch length and shaft diameter describe the upright body. A
   *   candle's `wick` and `wire` are the length and diameter of its wick.
   * - Torch `headDiameter` and `headLength` measure its wider head.
   * - Shade `height` and `shade` describe axial height and diameter.
   * - `wall` is the thickness of a shade or globe and `shadeMass` a standing
   *   lamp's shade within `mass`.
   * - Pendant `cord` and `wire` measure the cord's length from its hook to the
   *   shade and its diameter. `sway` is its farthest swing in degrees.
   *   The pendant checks the shade and lid against the ceiling at full swing.
   *   `swayDrop` and `swayRise` remain unit keys for older measurements. The
   *   current draw supplies neither as a dimension.
   * - Standing lamp `overall`, `stem` and `base` measure overall height, socket
   *   height and base diameter, `plate` and `post` the base's thickness and the
   *   stem's diameter, and `spoke` the diameter of the wires under its shade.
   * - Lantern `overall`, `base`, `bail`, `fount` and `wire` measure body
   *   height, base diameter, raised-bail height, fount height and bail wire
   *   diameter. Its `shade` and `crown` are the globe's lower and upper
   *   diameters, `tube` the diameter of its air tubes and `lift` how far the
   *   globe rises.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "headDiameter"
    | "headLength"
    | "height"
    | "shade"
    | "cord"
    | "overall"
    | "stem"
    | "base"
    | "bail"
    | "fount"
    | "wire"
    | "wick"
    | "crown"
    | "wall"
    | "plate"
    | "post"
    | "spoke"
    | "tube"
    | "lift"
    | "sway"
    | "swayDrop"
    | "swayRise"
    | "shadeMass"
    | "mass";

  /** Common units for the practical-light measurement tables. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LIGHT_UNITS;

  /** Source location, selected kind, optional scene ID and required inputs. */
  export type IParams =
    | ({ kind: "candle" } & AutoMovieArchetypeCandle.IParams)
    | ({ kind: "fireTorch" } & AutoMovieArchetypeFireTorch.IParams)
    | ({ kind: "pendant" } & AutoMovieArchetypePendantLamp.IParams)
    | AutoMovieArchetypeStandingLamp.IKindParams
    | ({ kind: "lantern" } & AutoMovieArchetypeLantern.IParams);

  /**
   * The published figures of the pendant, the standing forms and the lantern,
   * which a `specimen` replaces.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = LIGHT_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Selected kind and part parameters for that kind's producer. */
  export type IPartParams =
    | ({ readonly kind: "candle" } & AutoMovieArchetypeCandle.IPartParams)
    | ({ readonly kind: "fireTorch" } & AutoMovieArchetypeFireTorch.IPartParams)
    | ({ readonly kind: "pendant" } & AutoMovieArchetypePendantLamp.IPartParams)
    | ({ readonly kind: "tableLamp" | "floorLamp" } & Omit<
        AutoMovieArchetypeStandingLamp.IPartParams,
        "kind"
      >)
    | ({ readonly kind: "lantern" } & AutoMovieArchetypeLantern.IPartParams);

  /**
   * Declare the selected practical-light prop as a composable part through its named producer.
   *
   * @param params The kind and what differs from its producer's defaults.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    switch (params.kind) {
      case "candle":
        return AutoMovieArchetypeCandle.part(params);
      case "fireTorch":
        return AutoMovieArchetypeFireTorch.part(params);
      case "pendant":
        return AutoMovieArchetypePendantLamp.part(params);
      case "tableLamp":
      case "floorLamp":
        return AutoMovieArchetypeStandingLamp.part(params);
      case "lantern":
        return AutoMovieArchetypeLantern.part(params);
    }
  }
}
