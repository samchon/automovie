import { SCENIC_PARADE_BANNER_REFERENCE } from "../../internal/templates/props-equipment/hand-prop-parts/SCENIC_PARADE_BANNER_REFERENCE";
import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration, IAutoMovieModelYieldSheet, IAutoMoviePartAssembly } from "@automovie/interface";
import { declareScenicParadeBannerPart } from "../../internal/templates/props-equipment/hand-prop-parts/declareScenicParadeBannerPart";
import { SCENIC_PARADE_BANNER_COLORS } from "../../internal/templates/props-equipment/handheld-accessories/SCENIC_PARADE_BANNER_COLORS";
import type { ScenicParadeBannerDimension } from "../../internal/templates/props-equipment/handheld-accessories/ScenicParadeBannerDimension";

/** Declares a wide banner on two poles that two people carry. */
export namespace AutoMovieArchetypeScenicParadeBanner {

  /** What of a banner has a colour of its own; without one, its poles look like wood. */
  export type Colored = keyof typeof SCENIC_PARADE_BANNER_COLORS | "poles";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Exclude<Colored, "poles">, string>> = SCENIC_PARADE_BANNER_COLORS;

  /** One finished banner, including both poles. */
  export interface IParams
    extends
      Record<ScenicParadeBannerDimension, number>,
      Readonly<Partial<Record<"detail", "low" | "high">>> {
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
  > = SCENIC_PARADE_BANNER_REFERENCE;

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
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareScenicParadeBannerPart(params);
  }
}
