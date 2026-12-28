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
import { KENDO_TARE_REFERENCE } from "../../../internal/sport-implements/KENDO_TARE_REFERENCE";
import { KENDO_TARE_UNITS } from "../../../internal/sport-implements/KENDO_TARE_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createKendoTare } from "../../../internal/sport-implements/createKendoTare";
import { declareKendoTarePart } from "../../../internal/sport-parts/declareKendoTarePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The tare, the waist guard of kendo armour: a belt with three front flaps and two behind their gaps. */
export namespace AutoMovieArchetypeKendoTare {
  /**
   * The tare, the waist guard of kendo armour: a belt with three front flaps and two behind their gaps.
   *
   * It stands as worn by a body that faces `+Z`, `+Y` up and the wearer's left toward
   * `+X`. Its sides wrap round the hips and its flaps swing with the thighs.
   *
   * Use `detail: "high"` for the quilting of the belt and the flaps.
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
      createKendoTare(armour, seed),
      detail,
      SPORT_DRESSES.kendoTare,
    );
  }

  /**
   * The affordance ids:
   *
   * - `wear`: the belt's back, which lies on the lower abdomen.
   * - `wrapLeft` and `wrapRight`: the hinges of the belt's sides, which wrap back round the hips.
   * - `hangLeft`, `hangMiddle` and `hangRight`: the hinges of the front flaps, which swing forward.
   * - `hangRearLeft` and `hangRearRight`: the rear flaps' hinges, which follow the front ones.
   */
  export type Affordance =
    | "wear"
    | "wrapLeft"
    | "wrapRight"
    | "hangLeft"
    | "hangMiddle"
    | "hangRight"
    | "hangRearLeft"
    | "hangRearRight";

  /**
   * The free dimensions, metres, degrees and kilograms:
   *
   * - `width`: the belt laid flat.
   * - `height`: a front flap down.
   * - `depth`: the belt off the abdomen.
   * - `padThickness`: the padding of a flap.
   * - `beltHeight`: the belt.
   * - `beltTurn`: a side's turn back at rest.
   * - `beltBend`: a side's further wrap.
   * - `flapWidth`: a front flap across.
   * - `flapSwing`: how far a flap swings forward.
   * - `rearFlapWidth`: a rear flap across.
   * - `rearFlapHeight`: a rear flap down.
   * - `mass`: the whole piece.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "padThickness"
    | "beltHeight"
    | "beltTurn"
    | "beltBend"
    | "flapWidth"
    | "flapSwing"
    | "rearFlapWidth"
    | "rearFlapHeight"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = KENDO_TARE_UNITS;

  /** What a size is that neither its author nor a share of the piece gives. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...KENDO_TARE_REFERENCE,
    width: 0.4,
    height: 0.22,
    depth: 0.02,
    mass: 0.5,
    padThickness: 0.02,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `pad`: the quilted belt and flaps.
   */
  export type Colored = "pad";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.kendoTare;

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
    densities?: Readonly<Partial<Record<"pad", number>>>;

    /** How the padding gives way to a strike; rigid when absent. */
    padding?: Omit<IAutoMovieModelYieldSqueeze, "type">;

    /** The model's id, unique in a scene; `kendoTare` when absent. */
    id?: string;
  }

  /** A kendo tare waist guard as one part, metres, degrees and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly pressed?: IAutoMovieRigMaterial.IPressed;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a kendo waist guard as one part exposing `wear`, `wrap*` and `hang*`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareKendoTarePart(params);
  }
}
