import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BED_BANDS } from "../../internal/bed-geometry/BED_BANDS";
import { BED_UNITS } from "../../internal/bed-geometry/BED_UNITS";
import { createBedArchetype } from "../../internal/bed-geometry/createBedArchetype";
import { AutoMovieArchetypeBunkBed } from "./AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "./AutoMovieArchetypeCrib";
import { AutoMovieArchetypeGurney } from "./AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "./AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";
import { AutoMovieArchetypePlatformBed } from "./AutoMovieArchetypePlatformBed";

/** Replays saved bed variants through the named furniture producers. */
export namespace AutoMovieArchetypeBed {
  /**
   * Replay a stored platform bed, loose mattress, care bed, crib or bunk.
   *
   * @param params Saved kind, scene ID and applicable fixed dimensions. Only a
   *   loose mattress accepts `size`. The ID defaults to `bed`.
   * @param seed Numeric seed for free dimensions and the loose mattress size.
   *   Without a seed, a dimension or size left free is refused.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeBed.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBed.Affordance,
    AutoMovieArchetypeBed.Dimension
  > {
    return createBedArchetype(params, seed);
  }

  /** Resolves each saved bed kind to the named factory that builds it. */
  export interface IProducers {
    /** Platform bed factory accepting the `single` settings. */
    single: (
      params: AutoMovieArchetypePlatformBed.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePlatformBed.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Platform bed factory accepting the `double` settings. */
    double: (
      params: AutoMovieArchetypePlatformBed.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePlatformBed.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Floor mattress factory with an optional catalogue size. */
    mattress: (
      params: AutoMovieArchetypeMattress.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeMattress.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Hospital bed factory with a patient surface and side bars. */
    hospital: (
      params: AutoMovieArchetypeHospitalBed.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeHospitalBed.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Caster stretcher factory with a patient surface and side seats. */
    gurney: (
      params: AutoMovieArchetypeGurney.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeGurney.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Crib factory with an enclosed mattress and side grasp bars. */
    crib: (
      params: AutoMovieArchetypeCrib.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCrib.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Bunk bed factory with two mattress levels and a guard bar. */
    bunk: (
      params: AutoMovieArchetypeBunkBed.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeBunkBed.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;
  }

  /**
   * Named factory functions by saved kind. Call the selected factory with its
   * own options.
   */
  export const PRODUCERS: Readonly<IProducers> = {
    get single(): IProducers["single"] {
      return AutoMovieArchetypePlatformBed.create;
    },
    get double(): IProducers["double"] {
      return AutoMovieArchetypePlatformBed.create;
    },
    get mattress(): IProducers["mattress"] {
      return AutoMovieArchetypeMattress.create;
    },
    get hospital(): IProducers["hospital"] {
      return AutoMovieArchetypeHospitalBed.create;
    },
    get gurney(): IProducers["gurney"] {
      return AutoMovieArchetypeGurney.create;
    },
    get crib(): IProducers["crib"] {
      return AutoMovieArchetypeCrib.create;
    },
    get bunk(): IProducers["bunk"] {
      return AutoMovieArchetypeBunkBed.create;
    },
  };

  /**
   * The kinds of bed, each built by its own producer:
   *
   * - `single`, `double`: a platform bed 0.90 or 1.35 m wide,
   *   `AutoMovieArchetypePlatformBed`.
   * - `mattress`: a mattress laid on the floor, `AutoMovieArchetypeMattress`.
   * - `hospital`: a wheeled hospital bed with siderails,
   *   `AutoMovieArchetypeHospitalBed`.
   * - `gurney`: a stretcher on casters, `AutoMovieArchetypeGurney`.
   * - `crib`: a full-size crib with top rails, `AutoMovieArchetypeCrib`.
   * - `bunk`: a bunk bed with a guardrail, `AutoMovieArchetypeBunkBed`.
   */
  export type Kind =
    | "single"
    | "double"
    | "mattress"
    | "hospital"
    | "gurney"
    | "crib"
    | "bunk";

  /** Saved kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = [
    "single",
    "double",
    "mattress",
    "hospital",
    "gurney",
    "crib",
    "bunk",
  ];

  /**
   * The contacts available across saved bed kinds.
   *
   * `surface` is the mattress top, with the head at local `-Z`. In a bunk it is
   * the lower mattress. `leftSide` and `rightSide` frame its long edges on `+X`
   * and `-X`. A crib has no side seats. Hospital beds and cribs expose
   * `leftRail` and `rightRail` at their side bars. A bunk adds the `upper`
   * mattress surface and the continuous `-X` `guard`. A bunk and a platform bed
   * with a `footHeight` add `frontLeftLift`, `frontRightLift`, `rearLeftLift`
   * and `rearRightLift`, hook grips near the corners of the lower frame or the
   * side boards, `+Y` down, left `+X`, front `+Z`. A crib has the same four
   * under its flat lower side rails. The other kinds state in their own types
   * why they have none.
   */
  export type Affordance =
    | "frontLeftLift"
    | "frontRightLift"
    | "rearLeftLift"
    | "rearRightLift"
    | "surface"
    | "leftSide"
    | "rightSide"
    | "leftRail"
    | "rightRail"
    | "upper"
    | "guard";

  /**
   * The saved bed dimensions use metres, except `mass` in kilograms.
   *
   * `width` and `length` describe the mattress. `thickness` is mattress depth
   * in Y. Platform `height` is the mattress top. Crib `height` is the top of
   * the frame and bunk `height` is its overall height. `overallLength` and
   * `overallWidth` describe applicable outer frames. `litter` is the support
   * height below a care bed's mattress. `rail` is measured from the mattress
   * top on a hospital bed and from the mattress support on a crib. `gap`
   * separates bunk mattress supports and `clearance` gives the lower mattress
   * support height. `footHeight` stands a platform bed on feet, its side boards
   * this far above the floor and at least 0.05; absent, it stands flat.
   */
  export type Dimension =
    | "width"
    | "length"
    | "height"
    | "thickness"
    | "overallLength"
    | "overallWidth"
    | "litter"
    | "rail"
    | "gap"
    | "clearance"
    | "footHeight"
    | "mass";

  /** Metres for bed geometry and kilograms for empty model mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BED_UNITS;

  /** UK single or double catalogue size for a loose mattress. */
  export type Mattress = "single" | "double";

  /**
   * Saved bed kind, optional loose-mattress catalogue size and applicable band
   * dimensions.
   */
  export type IParams = IMattressParams | IFramedBedParams;

  /** A loose mattress, with its catalogue size. */
  export interface IMattressParams extends ISharedParams {
    /** Selects the loose mattress. */
    kind: "mattress";

    /**
     * Loose-mattress catalogue size. A seed draws an omitted one; without a
     * seed it is required.
     */
    size?: Mattress;
  }

  /** Any other bed, which has no loose-mattress catalogue size. */
  export interface IFramedBedParams extends ISharedParams {
    /** Selects the named construction and its applicable dimensions. */
    kind: Exclude<Kind, "mattress">;

    /** Never present: only a loose mattress has a catalogue size. */
    size?: never;
  }

  /**
   * Band dimensions by saved kind. The loose-mattress catalogue owns its width
   * and length.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = BED_BANDS;

  /**
   * The parameters every bed shares: its id and an override for any of its
   * dimensions, in that dimension's unit. An override out of its band is
   * refused, and each dimension left out is drawn from the seed.
   */
  interface ISharedParams extends Partial<Record<Dimension, number>> {
    readonly location: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `bed` when absent. */
    id?: string;
  }
}
