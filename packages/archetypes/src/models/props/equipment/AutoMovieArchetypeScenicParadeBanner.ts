import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareScenicParadeBannerPart } from "../../../internal/hand-prop-parts/declareScenicParadeBannerPart";
import { SCENIC_PARADE_BANNER_COLORS } from "../../../internal/handheld-accessories/SCENIC_PARADE_BANNER_COLORS";
import { SCENIC_POLE_DRESS } from "../../../internal/handheld-accessories/SCENIC_POLE_DRESS";
import type { ScenicParadeBannerAffordance } from "../../../internal/handheld-accessories/ScenicParadeBannerAffordance";
import type { ScenicParadeBannerDimension } from "../../../internal/handheld-accessories/ScenicParadeBannerDimension";
import { createScenicParadeBannerArchetype } from "../../../internal/handheld-accessories/createScenicParadeBannerArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a wide banner on two poles that two people carry. */
export namespace AutoMovieArchetypeScenicParadeBanner {
  /**
   * A wide parade banner carried as one prop by two performers. The pole bases
   * sit at local Y zero and the panel faces +Z. Use leftGrip on the negative-X
   * pole and rightGrip on the positive-X pole as separate carrier sites on the
   * same motion prop. The panel is fast to each pole along its seam; where the
   * author measured its cloth it hangs limp between them, and `poleGap` brings the
   * two poles nearer to each other. The face site marks
   * the panel center and spans the panel's front, read with model `+Y` up.
   *
   * Use `detail: "high"` to show the ferrule and the turned finial of each pole.
   *
   * @param params The set measurements, installed mass and source.
   * @param seed Optional seed recorded with the fixed inputs.
   * @returns A declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeScenicParadeBanner.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<ScenicParadeBannerAffordance, ScenicParadeBannerDimension> {
    const { detail, ...banner } = params;
    return dressModel(
      createScenicParadeBannerArchetype(banner, seed),
      detail,
      SCENIC_POLE_DRESS,
    );
  }

  /** What of a banner has a colour of its own; without one, its poles look like wood. */
  export type Colored = keyof typeof SCENIC_PARADE_BANNER_COLORS | "poles";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Exclude<Colored, "poles">, string>> = SCENIC_PARADE_BANNER_COLORS;

  /** One finished banner, including both poles. */
  export interface IParams
    extends
      Record<ScenicParadeBannerDimension, number>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Scene-unique id. The producer supplies a default when omitted. */
    id?: string;
    /** What was measured of the panel's cloth; absent, the panel is a stiff board. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    /** The poles' colour and what differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured parade banner.
   */
  export const REFERENCE: Readonly<
    Record<ScenicParadeBannerDimension, number>
  > = {
    width: 1.8,
    panelHeight: 0.5,
    depth: 0.012,
    poleHeight: 1.4,
    poleDiameter: 0.034,
    mass: 1.5,
  };

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a two-pole parade banner is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<ScenicParadeBannerDimension, "mass">, PartMeasure>>> {
    /** What was measured of the panel's cloth; absent, the panel is a stiff board. */
    readonly sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass of the complete banner with both poles, kilograms. */
    readonly kg?: number;
  }

  /**
   * Declare a two-pole parade banner standing on the origin with `leftGrip`, `rightGrip`,
   * `leftSeam`, `rightSeam` and `face`.
   *
   * @param params What differs from {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareScenicParadeBannerPart(params, REFERENCE);
  }
}
