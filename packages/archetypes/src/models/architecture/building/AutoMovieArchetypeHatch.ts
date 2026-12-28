import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareHatchPartParams } from "../../../internal/architecture-parts/IDeclareHatchPartParams";
import { declareHatchPart } from "../../../internal/architecture-parts/declareHatchPart";

import { HATCH_BANDS } from "../../../internal/building-openings/HATCH_BANDS";
import { HATCH_DATA_HATCH } from "../../../internal/building-openings/HATCH_DATA_HATCH";
import { HATCH_UNITS } from "../../../internal/building-openings/HATCH_UNITS";
import { createHatchArchetype } from "../../../internal/building-openings/createHatchArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs a steel roof hatch with a hinged cover, underside push site and
 * fixed opening.
 */
export namespace AutoMovieArchetypeHatch {
  /**
   * Build a steel roof hatch with its curb at model Y zero.
   *
   * The `hinge` runs along the `-Z` curb and turns the cover by the build's `swing`
   * around `-X`, raising the `+Z` edge. The underside `push` travels with the
   * cover. The opening stays on the fixed curb plane.
   *
   * @param params Optional scene ID, another size and the mass: within the band
   *   for the maker's size, and always stated for another. The default ID is
   *   `hatch`.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHatch.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHatch.Affordance,
    AutoMovieArchetypeHatch.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createHatchArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.hatch,
    );
  }

  /** Cover `hinge`, its moving underside `push`, and fixed roof `mouth`. */
  export type Affordance = "hinge" | "push" | "mouth";

  /** The hatch's authorable whole mass in kilograms. */
  export type Dimension = "mass";

  /** Kilograms for the hatch's mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HATCH_UNITS;

  /** What a hatch is made to, metres unless stated. */
  export interface IBuild {
    /** The opening from the ladder's side to the hinge, along `Z`. */
    width: number;

    /** The opening along the hinge, `X`. */
    length: number;

    /** The height of the curb. */
    curb: number;

    /** The thickness of the curb's walls. */
    wall: number;

    /** The thickness of the cover. */
    cover: number;

    /** Degrees the cover opens. */
    swing: number;
  }

  /** The maker's hatch, which is built where the author states no size. */
  export const BUILD: Readonly<IBuild> = HATCH_DATA_HATCH;

  /** Optional scene ID, size and mass. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `hatch`. */
    id?: string;

    /**
     * Sizes of another hatch, over {@link BUILD}. The maker's band of mass is
     * then not this hatch's, so its `mass` is required.
     */
    build?: Partial<IBuild>;

    /** Color of the curb and the cover, as `#rrggbb`; an authored one when absent. */
    color?: string;
  }

  /** The admitted 50 to 83 kilogram range for the maker's hatch. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> =
    HATCH_BANDS;

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 66.5 } as const;

  /** Parameters for declaring a steel roof hatch as a reusable part. */
  export type IPartParams = IDeclareHatchPartParams;

  /**
   * Declare a steel roof hatch as a composable part with hinged cover, underside
   * `push` site and fixed `mouth`. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for a framed cover and broken curb edges.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareHatchPart(params);
  }
}
