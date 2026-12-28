import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFriction,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareFloorHazardPatchPart } from "../../../internal/architecture-parts/declareFloorHazardPatchPart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { FLOOR_HAZARD_REFERENCE } from "../../../internal/floor-hazard-patch/FLOOR_HAZARD_REFERENCE";
import { FLOOR_HAZARD_UNITS } from "../../../internal/floor-hazard-patch/FLOOR_HAZARD_UNITS";
import { FLOOR_WATER_LOOKS } from "../../../internal/floor-hazard-patch/FLOOR_WATER_LOOKS";
import { WET_FLOOR_SIGN_BUILD } from "../../../internal/floor-hazard-patch/WET_FLOOR_SIGN_BUILD";
import { WET_FLOOR_SIGN_COLORS } from "../../../internal/floor-hazard-patch/WET_FLOOR_SIGN_COLORS";
import { createFloorHazardPatchArchetype } from "../../../internal/floor-hazard-patch/createFloorHazardPatchArchetype";

/** Declares a puddle, a wet floor patch or the sign that warns of one. */
export namespace AutoMovieArchetypeFloorHazardPatch {
  /**
   * Declare water lying level on the floor inside a stated outline, or a wet
   * floor sign standing on it.
   *
   * The water weighs what its outline and thickness hold. The sign is a model of
   * its own, so a hand can carry it to the water: two panels lean together
   * under a cap with a carrying bar, one facing `+Z` and one `-Z`, and fold
   * flat to be carried.
   *
   * @param params The kind, source location, an optional scene ID and that
   *   kind's sizes. A size of another kind is reported.
   * @param seed Compiler seed, unused: every value is stated.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFloorHazardPatch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFloorHazardPatch.Affordance,
    AutoMovieArchetypeFloorHazardPatch.Dimension
  > {
    return createFloorHazardPatchArchetype(params, seed);
  }

  /** The kinds that are water: rain outdoors, a spill or mopped floor indoors. */
  export type Water = "puddle" | "wetFloorPatch";

  /** Water, or the A-shaped sign set up beside it. */
  export type Kind = Water | "wetFloorSign";

  /** Every kind. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    puddle: true,
    wetFloorPatch: true,
    wetFloorSign: true,
  });

  /**
   * - `perimeter`: the water's surface inside the stated outline, `+Y` up.
   * - `center`: the water's surface over the centroid of its volume, `+Y` up.
   * - `signGrip`: the sign's carrying bar along `+X`, `+Y` up.
   * - `frontFold`: the front panel's hinge under the cap, from standing to
   *   folded. `backFold`, the other panel's, follows it.
   */
  export type Affordance = "perimeter" | "center" | "signGrip" | "frontFold" | "backFold";

  /**
   * The water's `thickness`, or the sign's `width`, `height` up to the middle of
   * its bar, `spread` between its feet and `panel` thickness, all metres, and
   * the `mass` in kilograms: stated for the sign, computed for water.
   */
  export type Dimension =
    | "thickness"
    | "width"
    | "height"
    | "spread"
    | "panel"
    | "mass";

  /** Metres for lengths, kilograms for mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FLOOR_HAZARD_UNITS;

  /** A point of the outline on the floor, metres. */
  export interface IPoint {
    /** Across, left positive. */
    x: number;

    /** Forward positive. */
    z: number;
  }

  /** The water's outline, thickness and slipperiness. */
  export interface IWater {
    /** The outline round the water, at least three points in order. */
    footprint: readonly IPoint[];

    /** Depth of the water above the floor, metres. */
    thickness: number;

    /**
     * How slippery the wet floor is to each material that treads on it.
     *
     * The coefficients belong to the floor under the water, so measure or look
     * them up for that floor. A material left out has no friction on the water.
     */
    friction: readonly IAutoMovieModelFriction[];
  }

  /** The sign's sizes, metres, and its mass, kilograms. */
  export type ISign = Record<
    "width" | "height" | "spread" | "panel" | "mass",
    number
  >;

  /** The sizes one kind states. */
  export type IReference<K extends Kind> = K extends Water ? IWater : ISign;

  /** What every kind states. */
  export interface IBase {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `floorHazard`. */
    id?: string;
  }

  /** The kind and location of water, with what {@link IWater} states. */
  export interface IWaterParams extends IBase, IWater {
    /** Which water. */
    kind: Water;

    /** What differs from the water's {@link LOOKS}. */
    look?: Partial<IWaterLook>;
  }

  /** How the water's surface shows. */
  export interface IWaterLook {
    /** Its color, as `#rrggbb`. */
    color: string;

    /** From 0, clear, to 1, opaque. */
    opacity: number;

    /** From 0, a mirror, to 1, dull. */
    roughness: number;
  }

  /** The authored look of each water. */
  export const LOOKS: Readonly<Record<Water, Readonly<IWaterLook>>> =
    FLOOR_WATER_LOOKS;

  /** The location and sizes of a sign. */
  export type ISignParams = IBase &
    ISign & {
      /** The sign. */
      kind: "wetFloorSign";

      /** What differs from {@link SIGN_BUILD}. */
      build?: Partial<ISignBuild>;

      /** What differs from {@link SIGN_COLORS}, as `#rrggbb`. */
      colors?: Readonly<Partial<Record<SignColored, string>>>;
    };

  /** A sign's cap and carrying bar, in metres unless stated, and its warning. */
  export interface ISignBuild {
    /** Length of the bar between its posts' middles. */
    bar: number;

    /** Radius of the bar and its posts. */
    rod: number;

    /** The bar's middle above the cap, room for the fingers. */
    rise: number;

    /** Height of the cap over the panels' upper edges. */
    cap: number;

    /** Depth of the cap, in thicknesses of a panel. */
    capDepth: number;

    /** The outline of the warning on each panel and the hole in it. */
    warning: { outline: readonly IMark[]; hole: readonly IMark[] };
  }

  /** A point of the warning from the panel's middle, in widths of the panel. */
  export interface IMark {
    x: number;
    y: number;
  }

  /** The stock cap, bar and warning. The sizes are estimates that an author can state over. */
  export const SIGN_BUILD: Readonly<ISignBuild> = WET_FLOOR_SIGN_BUILD;

  /**
   * What of a sign has a color of its own:
   *
   * - `sign`: the panels, the cap and the bar.
   * - `warning`: the warning.
   */
  export type SignColored = "sign" | "warning";

  /** The colors where the author states none; all of them are authored. */
  export const SIGN_COLORS: Readonly<Record<SignColored, string>> =
    WET_FLOOR_SIGN_COLORS;

  /** Water or a sign. */
  export type IParams = IWaterParams | ISignParams;

  /** No measured range was read; every value is stated. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { puddle: {}, wetFloorPatch: {}, wetFloorSign: {} };

  /**
   * One layout of each kind; its sizes are estimates.
   *
   * The friction of both waters is rubber's on wet concrete.
   */
  export const REFERENCE: { readonly [K in Kind]: IReference<K> } =
    FLOOR_HAZARD_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Parameters for declaring a water hazard patch as a reusable part. */
  export interface IWaterPartParams {
    readonly kind: Water;
    readonly footprint?: readonly IPoint[];
    readonly thickness?: IAutoMovieModelDeclaration.IBind<number, string>;
    readonly look?: Partial<IWaterLook>;
  }

  /** Parameters for declaring a folding wet floor sign as a reusable part. */
  export interface ISignPartParams
    extends Readonly<
      Partial<Record<keyof ISign, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly kind: "wetFloorSign";
    readonly build?: Partial<ISignBuild>;
    readonly colors?: Readonly<Partial<Record<SignColored, string>>>;
  }

  /** Parameters for declaring a floor hazard patch or wet floor sign as a reusable part. */
  export type IPartParams = IWaterPartParams | ISignPartParams;

  /**
   * Declare a puddle, wet floor patch or folding wet floor sign as a reusable part.
   *
   * Water patches expose `perimeter` and `center` sites and have nothing further to show in high
   * detail. Wet floor signs expose `signGrip` and coupled `frontFold` / `backFold` controls, with
   * moulded panels, cap and carrying bar in `detail: "high"`.
   */
  export function part(
    params: IPartParams = { kind: "puddle" },
  ): IAutoMoviePartAssembly {
    return declareFloorHazardPatchPart(params);
  }
}
