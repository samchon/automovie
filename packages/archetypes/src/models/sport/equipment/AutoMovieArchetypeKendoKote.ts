import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { KENDO_KOTE_REFERENCE } from "../../../internal/sport-implements/KENDO_KOTE_REFERENCE";
import { KENDO_KOTE_UNITS } from "../../../internal/sport-implements/KENDO_KOTE_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createKendoKote } from "../../../internal/sport-implements/createKendoKote";
import { declareKendoKotePart } from "../../../internal/sport-parts/declareKendoKotePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The kote, the padded gauntlet of kendo armour, which bends at the wrist. */
export namespace AutoMovieArchetypeKendoKote {
  /**
   * The kote, the padded gauntlet of kendo armour, which bends at the wrist.
   *
   * It is worn with the fingers along `+Y` and the back of the hand toward `-Z`.
   *
   * Use `detail: "high"` for the stitched cuff.
   *
   * @param params Its outer sizes, its padding and mass, and any lesser size that its
   *   author measured.
   * @param seed Not read, for nothing here is left to chance.
   * @returns The model declaration.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...armour } = params;
    return dressModel(
      createKendoKote(armour, seed),
      detail,
      SPORT_DRESSES.kendoKote,
    );
  }

  /**
   * The affordance ids:
   *
   * - `wear`: the inside of the mitten's back, which lies on the back of the hand.
   * - `kote`: the struck wrist, on the cuff on the side of the hand's back.
   * - `wrist`: the hinge that bends the mitten toward the palm.
   */
  export type Affordance =
    | "wear"
    | "kote"
    | "wrist";

  /**
   * The free dimensions, metres, degrees and kilograms:
   *
   * - `width`: the mitten across.
   * - `height`: from the cuff's end to the fingertips.
   * - `depth`: the mitten's thickness.
   * - `padThickness`: the padding.
   * - `cuffLength`: the cuff along the forearm.
   * - `cuffDiameter`: the cuff across.
   * - `wristBend`: how far the mitten bends toward the palm.
   * - `wearReach`: the middle of the hand's back beyond the wrist.
   * - `strikeReach`: the struck place on the cuff before the wrist.
   * - `thumbDiameter`: the thumb across.
   * - `thumbLength`: the thumb.
   * - `thumbGap`: the opening of the mitten's wall round the thumb.
   * - `thumbSpread`: the thumb from the fingers' way.
   * - `mass`: the whole piece.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "padThickness"
    | "cuffLength"
    | "cuffDiameter"
    | "wristBend"
    | "wearReach"
    | "strikeReach"
    | "thumbDiameter"
    | "thumbLength"
    | "thumbGap"
    | "thumbSpread"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KENDO_KOTE_UNITS;

  /** What a size is that neither its author nor a share of the piece gives. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...KENDO_KOTE_REFERENCE,
    width: 0.13,
    height: 0.3,
    depth: 0.1,
    mass: 0.25,
    padThickness: 0.015,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `cuff`: the end of the sleeve.
   * - `pad`: the quilted rest.
   */
  export type Colored = "cuff" | "pad";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.kendoKote;

  /** The parameters. A lesser size follows the outer ones when absent. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    width: number;
    height: number;
    depth: number;
    padThickness: number;
    mass: number;

    /** The hand it is made for; `right` when absent. */
    hand?: "left" | "right";

    /** How heavy each material is beside the others; the references when absent. */
    densities?: Readonly<Partial<Record<"pad", number>>>;

    /** How the padding gives way to a strike; rigid when absent. */
    padding?: Omit<IAutoMovieModelYieldSqueeze, "type">;

    /** The model's id, unique in a scene; `kendoKote` when absent. */
    id?: string;
  }

  /** A kendo kote gauntlet as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly hand?: "left" | "right";
    readonly massKg?: PartMeasure;
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a kendo gauntlet as one part exposing `wear`, `kote` and `wrist`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKendoKotePart(params);
  }
}
