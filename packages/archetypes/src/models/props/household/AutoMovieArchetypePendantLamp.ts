import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { PENDANT_LAMP_SIZES } from "../../../internal/household-parts/PENDANT_LAMP_SIZES";
import { declarePendantLampPart } from "../../../internal/household-parts/declarePendantLampPart";
import { HOME_LIGHT_DRESSES } from "../../../internal/practical-lighting/HOME_LIGHT_DRESSES";
import { LIGHT_COLORS } from "../../../internal/practical-lighting/LIGHT_COLORS";
import { createPendantLampArchetype } from "../../../internal/practical-lighting/createPendantLampArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeLight } from "./AutoMovieArchetypeLight";

/** Declares a suspended lamp with a ceiling hook and downward shade socket. */
export namespace AutoMovieArchetypePendantLamp {
  /**
   * Declare a pendant suspended from a ceiling hook at the model origin.
   *
   * The cord runs along `-Y` to a hollow shade, closed above and open below.
   * The `light` socket points down from the shade's closed top. Cord and shade
   * swing about the hook as one piece, by the flexion of the ball joint `swing`
   * about X and its abduction about Z, together as far as `sway` in any direction.
   *
   * @param params Source location, optional scene ID, authored mass and the
   *   sizes of a `specimen`, each of which it requires. The ID defaults to
   *   `light`.
   * @param seed Compiler seed for unresolved measurements.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypePendantLamp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePendantLamp.Affordance,
    AutoMovieArchetypePendantLamp.Dimension
  > {
    return dressModel(
      createPendantLampArchetype(params, seed),
      detail,
      HOME_LIGHT_DRESSES.pendant,
    );
  }

  /** Dimensions resolved in the shared practical-light draw. */
  export type Dimension = AutoMovieArchetypeLight.Dimension;

  /**
   * Ceiling `hook`, a `grip` on the shade's rim, downward `light` inside the
   * shade, and the joint of its `swing`.
   */
  export type Affordance = "grip" | "hook" | "light" | "swing";

  /**
   * Source location, optional ID, authored mass in kilograms, and optional
   * cord drop, shade height and shade diameter in metres.
   */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `light`. */
    id?: string;

    /**
     * `published`, the default, takes the maker's sizes; `specimen` the
     * author's, who then states each of them.
     */
    size?: AutoMovieArchetypeLight.Size;

    /** Shade axial height in metres. */
    height?: number;

    /** Shade diameter in metres. */
    shade?: number;

    /** Cord drop from the ceiling hook to the shade top in metres. */
    cord?: number;

    /** Diameter of the cord in metres. */
    wire?: number;

    /** Thickness of the shade's wall in metres. */
    wall?: number;

    /**
     * Farthest swing in any direction in degrees, short of the ceiling.
     *
     * @default 45
     */
    sway?: number;

    /** Total pendant mass in kilograms. */
    mass: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The parts that have a color of their own. */
  export type Colored = "cord" | "shade";

  /** A pendant's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = LIGHT_COLORS.pendant;

  /**
   * Reference mass in kilograms, for display and for callers without a weighed
   * pendant lamp.
   */
  export const REFERENCE: Readonly<Pick<IParams, "mass">> = {
    mass: 1.36,
  };

  /** The sizes of a pendant lamp as a part. */
  export type PartDimension = "height" | "shade" | "cord" | "wire" | "wall";

  /** One pendant lamp, metres and kilograms. */
  export const SIZES: Readonly<Record<PartDimension | "mass", number>> =
    PENDANT_LAMP_SIZES;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a pendant lamp. */
  export interface IPartParams
    extends Readonly<Partial<Record<PartDimension, PartMeasure>>> {
    /** Farthest swing to each side in degrees, less than 90; 45 when absent. */
    readonly sway?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the lamp of {@link SIZES} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /**
   * Declare a lamp that hangs along `-Y` from its ceiling `hook` at the origin.
   *
   * Cord and shade swing about the hook as one piece: `swing` about `+X`, toward the back,
   * and `swingSide` about the `+Z` that goes with it, toward the left, each as far as `sway`
   * to both sides. `light` faces down under the closed top of the shade, and `grip` is its
   * rim at `-X`.
   *
   * @param params What differs from {@link SIZES}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePendantLampPart(params, SIZES);
  }
}
