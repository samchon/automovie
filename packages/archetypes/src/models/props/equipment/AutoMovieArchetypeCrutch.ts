import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareCrutchPart } from "../../../internal/aid-parts/declareCrutchPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CRUTCH_BANDS } from "../../../internal/handheld-accessories/CRUTCH_BANDS";
import { CRUTCH_COLORS } from "../../../internal/handheld-accessories/CRUTCH_COLORS";
import { CRUTCH_DRESS } from "../../../internal/handheld-accessories/CRUTCH_DRESS";
import { createCrutchArchetype } from "../../../internal/handheld-accessories/createCrutchArchetype";
import { drawCrutch } from "../../../internal/handheld-accessories/drawCrutch";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a forearm crutch with an open cuff. */
export namespace AutoMovieArchetypeCrutch {
  /**
   * A single digital forearm crutch with an open half cuff, a handle along `+Z`
   * and a base that stands at the origin. The grip is on the handle's axis and
   * the tip is on the real bottom face with its local `+Y` pointing down.
   *
   * Use `detail: "high"` to show the rubber foot, the sliding tubes, the contoured grip
   * and the flat band of the cuff.
   *
   * @param params Source and measured support geometry in metres and kilograms.
   * @param seed Stream for an adjustable setting.
   * @returns A support declaration with its grip and floor contacts.
   */
  export function create(
    params: AutoMovieArchetypeCrutch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCrutch.Affordance,
    AutoMovieArchetypeCrutch.Dimension
  > {
    const { detail, ...crutch } = params;
    return dressModel(
      createCrutchArchetype(crutch, seed),
      detail,
      CRUTCH_DRESS,
      drawCrutch,
    );
  }

  /**
   * The crutch as a composable part, at the sizes of {@link REFERENCE}, the published ones and
   * the middle of {@link BANDS} where the author states no other.
   *
   * It stands as {@link create} stands it and has the same places. The band of its cuff stands
   * before the post, so the opening is `cuffDiameter` wide. The published mass holds for the
   * published sizes, and any other crutch weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCrutchPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the published crutch, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<AuthoredDimension, "mass">, PartMeasure>>> {
    /** Wall of the tubes; an estimate when absent. */
    readonly tubeWall?: PartMeasure;

    /**
     * An inline or registered handle, optionally bound as a use, with a site `grip`.
     * Its port `base` meets the shaft axis at `height` with `+Y` forward.
     * A replacement supplies both grip dimensions.
     */
    readonly handle?: IAutoMoviePartUse["part"] | IAutoMoviePartUse;

    /** Mass of the whole crutch, kilograms. */
    readonly kg?: number;
  }

  /* The crutch's settings and local contacts. */
  /**
   * The affordance ids. The crutch stands on its base at the origin with its
   * handle reaching along `+Z`:
   *
   * - `grip`: the handle at the floor-to-grip `height`, `handleLength` long, a
   *   handle one hand bears on in a power grip round it. Its frame sits at the
   *   handle's middle with `+Y` up and `+X` along `+Z`; any turn about it is
   *   the same grasp.
   * - `tip`: the base's bottom face at the origin, the floor contact, a surface
   *   whose `+Y` points down.
   * - `cuff`: the centre of the forearm opening, with `+Y` up and `+Z`
   *   toward the open side. Its clear radius accounts for the inclined post.
   */
  export type Affordance = "grip" | "tip" | "cuff";

  /**
   * `height` is the distance from the floor to the handle axis and `rise` from
   * there to the cuff. Metres, and kilograms for the mass.
   */
  export type AuthoredDimension =
    | "height"
    | "shaft"
    | "baseHeight"
    | "baseRadius"
    | "cuffSection"
    | "topSetback"
    | "rise"
    | "handleLength"
    | "handleDiameter"
    | "cuffDiameter"
    | "mass";

  /** The sizes and the offset of the cuff's inclined ends. */
  export type Dimension = AuthoredDimension | "endLean" | "endOffset";

  /** What of a crutch has a colour of its own. */
  export type Colored = keyof typeof CRUTCH_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = CRUTCH_COLORS;

  /** Source and independent measurements. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    height?: number;
    shaft: number;
    baseHeight: number;
    baseRadius: number;
    cuffSection: number;
    topSetback: number;

    /** Height of the cuff over the handle; 9 in when absent. */
    rise?: number;

    /** The handle's length and diameter; 4.25 in and 1.5 in when absent. */
    handleLength?: number;
    handleDiameter?: number;

    /** Inside diameter of the cuff; 3.5 in when absent. */
    cuffDiameter?: number;

    /** Mass of the whole crutch, kilograms; the cited one's when absent. */
    mass?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Manufacturer envelope. */
  export const BANDS: Readonly<Record<"height", IAutoMovieModelBand>> = CRUTCH_BANDS;

  /**
   * Reference hardware measurements in metres, for display and for callers
   * without a measured crutch.
   */
  export const REFERENCE: Readonly<
    Record<
      "shaft" | "baseHeight" | "baseRadius" | "cuffSection" | "topSetback",
      number
    >
  > = {
    shaft: 0.011,
    baseRadius: 0.023,
    baseHeight: 0.037,
    cuffSection: 0.007,
    topSetback: 0.06,
  };
}
