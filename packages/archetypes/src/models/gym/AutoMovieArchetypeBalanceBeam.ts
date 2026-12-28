import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { BALANCE_BEAM_BANDS } from "../../internal/balance-apparatus/BALANCE_BEAM_BANDS";
import { BALANCE_BEAM_UNITS } from "../../internal/balance-apparatus/BALANCE_BEAM_UNITS";
import { BALANCE_COLORS } from "../../internal/balance-apparatus/BALANCE_COLORS";
import { BALANCE_DRESSES } from "../../internal/balance-apparatus/BALANCE_DRESSES";
import { createBalanceBeamArchetype } from "../../internal/balance-apparatus/createBalanceBeamArchetype";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareBalanceBeamPart } from "../../internal/gym-parts/declareBalanceBeamPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** The balance beam of women's gymnastics: a narrow padded beam on two legs. */
export namespace AutoMovieArchetypeBalanceBeam {
  /**
   * A competition balance beam with a narrow flat bearing surface, shaped sides,
   * padded ends and two braced floor stands. The beam runs along Z with its base at floor level
   * and its top socket at the centre of the bearing surface.
   *
   * Use `detail: "high"` for a beam with round edges, padded ends and rolled stands.
   *
   * @param params Installed mass, regulation dimensions and source.
   * @param seed Selects unspecified dimensions within their tolerances.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBalanceBeam.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBalanceBeam.Affordance,
    AutoMovieArchetypeBalanceBeam.Dimension
  > {
    const { detail, ...beam } = params;
    return dressModel(
      createBalanceBeamArchetype(beam, seed),
      detail,
      BALANCE_DRESSES.balanceBeam,
    );
  }

  /* Companion dimensions and support for the competition balance beam. */
  /**
   * The affordance id `top`: the beam's flat top, where a gymnast's feet
   * and hands land, an unrotated frame at its middle `height` above the floor
   * with `+Y` up. It is the top's `width` across along `X` and the beam's
   * `length` along `Z`.
   */
  export type Affordance = "top";

  /**
   * Length along Z, top height, top width, section width and depth, and total
   * mass.
   *
   * `padding` is the thickness of the pad at either end, within the length.
   * `stands` sets the two stands apart along the beam. A stand's base measures
   * `baseWidth` across the beam, `baseHeight` and `baseDepth`, its post `postWidth`
   * by `postDepth`, and `brace` is the diameter of its slanting braces.
   */
  export type Dimension =
    | "length"
    | "height"
    | "width"
    | "sectionWidth"
    | "sectionDepth"
    | "mass"
    | "padding" | "stands"
    | "baseWidth" | "baseHeight" | "baseDepth"
    | "postWidth" | "postDepth" | "brace";

  /**
   * The parts that have a color of their own:
   *
   * - `beam`, `pads`: the beam and the padding of its ends.
   * - `stands`, `feet`: the stands with their braces, and their feet.
   */
  export type Colored = "beam" | "pads" | "feet" | "stands";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BALANCE_COLORS.balanceBeam;

  /** Fixed dimension overrides and the scene model id. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** Metres for geometry and kilograms for model mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BALANCE_BEAM_UNITS;

  /** Competition tolerances. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    BALANCE_BEAM_BANDS;

  /** Reference mass in kilograms. */
  export const REFERENCE = { mass: 85 } as const;

  /** A beam that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The whole apparatus, kilograms. */
    readonly massKg?: PartMeasure;

    /** Matter of all but the foam pads; `composite` when absent. */
    readonly material?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a balance beam as one part that stands on the floor over `base`, the beam along
   * `Z` and its upper face at the site `top`.
   *
   * @param params Any size in place of the middle of the norm's.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBalanceBeamPart(params);
  }
}
