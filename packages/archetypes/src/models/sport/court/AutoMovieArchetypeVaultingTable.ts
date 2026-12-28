import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareVaultingTablePart } from "../../../internal/sport-parts/declareVaultingTablePart";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRAWINGS } from "../../../internal/sport-implements/SPORT_DRAWINGS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { VAULTING_TABLE_BANDS } from "../../../internal/sport-implements/VAULTING_TABLE_BANDS";
import { VAULTING_TABLE_REFERENCE } from "../../../internal/sport-implements/VAULTING_TABLE_REFERENCE";
import { VAULTING_TABLE_UNITS } from "../../../internal/sport-implements/VAULTING_TABLE_UNITS";
import { createVaultingTableArchetype } from "../../../internal/sport-implements/createVaultingTableArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The vaulting table or horse a gymnast's hands push off from. */
export namespace AutoMovieArchetypeVaultingTable {
  /**
   * The kinds:
   *
   * - `men`: the men's table, its top 1.34 to 1.36 m up.
   * - `women`: the women's table, its top 1.24 to 1.26 m up.
   */
  export type Kind = "men" | "women";

  /** The affordance ids: `top`, the level top the hands come down on. */
  export type Affordance = "top";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the top above the floor.
   * - `length`: the top along `Z`, the run's direction.
   * - `width`: the top along `X`.
   * - `baseThickness`: the base plate's.
   * - `columnDiameter`: the column's.
   * - `topThickness`: the padded top's.
   * - `noseLength`: how much of the top's length curves down toward the run.
   * - `noseDrop`: how far it curves down.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "length"
    | "width"
    | "baseThickness"
    | "columnDiameter"
    | "topThickness"
    | "noseLength"
    | "noseDrop"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `top`: the padded top.
   * - `frame`: the column and the base.
   */
  export type Colored = "top" | "frame";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.vaultingTable;

  /**
   * The parameters: the kind, and any free dimension stated in place of a drawn
   * one, inside the norm's range or not.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    frameDensity: number;
    mass: number;
    baseThickness: number;
    columnDiameter: number;
    topThickness: number;
    /** Whose norms it keeps; its author's own where absent, who then states its top. */
    kind?: Kind;

    /** The model's id, unique in a scene; `vaultingTable` when absent. */
    id?: string;
  }

  /**
   * A vaulting table: the padded top on a pedestal a gymnast's hands push off
   * in a vault.
   *
   * It stands on the floor with the middle of its base at the origin, the
   * gymnast running in from `-Z`. The top is a padded block whose long side
   * runs along `Z` and whose nose curves down toward the run; `top` is the
   * level rest of it, where the hands come down.
   *
   * Use `detail: "high"` for the rolled padding of the top and the broken edges of the base.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeVaultingTable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVaultingTable.Affordance,
    AutoMovieArchetypeVaultingTable.Dimension
  > {
    const { detail, ...table } = params;
    return dressModel(
      createVaultingTableArchetype(table, seed),
      detail,
      SPORT_DRESSES.vaultingTable,
      () => SPORT_DRAWINGS.vaultingTable,
    );
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = VAULTING_TABLE_UNITS;

  /** What a dimension is where the author states none. */
  export const REFERENCE = {
    ...VAULTING_TABLE_REFERENCE,
    frameDensity: 4,
    mass: 80,
    baseThickness: 0.05,
    columnDiameter: 0.12,
    topThickness: 0.25,
  } as const;
  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = VAULTING_TABLE_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      men: true,
      women: true,
    }),
  } as const;

  /** A vaulting table as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a gymnastics vaulting table as one part standing on its base plate at the origin.
   *
   * Exposes `top`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareVaultingTablePart(params);
  }
}
