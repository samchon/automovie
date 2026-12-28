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
import { KENDO_DO_REFERENCE } from "../../../internal/sport-implements/KENDO_DO_REFERENCE";
import { KENDO_DO_UNITS } from "../../../internal/sport-implements/KENDO_DO_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRAWINGS } from "../../../internal/sport-implements/SPORT_DRAWINGS";
import { createKendoDo } from "../../../internal/sport-implements/createKendoDo";
import { declareKendoDoPart } from "../../../internal/sport-parts/declareKendoDoPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The do, the breastplate of kendo armour, with the padded chest that stands on its plate. */
export namespace AutoMovieArchetypeKendoDo {
  /**
   * The do, the breastplate of kendo armour, with the padded chest that stands on its plate.
   *
   * It stands as worn by a body that faces `+Z`, `+Y` up and the wearer's left toward
   * `+X`.
   *
   * Use `detail: "high"` for a round plate with bound edges.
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
      createKendoDo(armour, seed),
      detail,
      [],
      () => SPORT_DRAWINGS.kendoDo,
    );
  }

  /**
   * The affordance ids:
   *
   * - `wear`: the inside centre, which lies on the solar plexus.
   * - `migiDo` and `hidariDo`: the struck right and left sides, facing out and forward.
   */
  export type Affordance =
    | "wear"
    | "migiDo"
    | "hidariDo";

  /**
   * The free dimensions, metres, degrees and kilograms:
   *
   * - `width`: the plate across.
   * - `height`: from the plate's foot to the chest's top.
   * - `depth`: the front before the solar plexus.
   * - `padThickness`: the plate and the chest's padding.
   * - `plateHeight`: the plate, below the chest.
   * - `wrap`: how far the sides reach back from the front.
   * - `chestArc`: the part of the plate's half round that the chest covers.
   * - `mass`: the whole piece.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "padThickness"
    | "plateHeight"
    | "wrap"
    | "chestArc"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KENDO_DO_UNITS;

  /** What a size is that neither its author nor a share of the piece gives. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...KENDO_DO_REFERENCE,
    width: 0.36,
    height: 0.4,
    depth: 0.06,
    mass: 1.2,
    padThickness: 0.02,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `plate`: the breastplate.
   * - `pad`: the quilted chest.
   */
  export type Colored = "plate" | "pad";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.kendoDo;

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

    /** How heavy each material is beside the others; the references when absent. */
    densities?: Readonly<Partial<Record<"pad" | "plate", number>>>;

    /** How the padding gives way to a strike; rigid when absent. */
    padding?: Omit<IAutoMovieModelYieldSqueeze, "type">;

    /** The model's id, unique in a scene; `kendoDo` when absent. */
    id?: string;
  }

  /** A kendo do as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a kendo breastplate as one part exposing `wear`, `hidariDo` and `migiDo`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKendoDoPart(params);
  }
}
