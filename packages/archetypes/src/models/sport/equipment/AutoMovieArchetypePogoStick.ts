import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { POGO_STICK_COLORS } from "../../../internal/pogo-stick/POGO_STICK_COLORS";
import { POGO_STICK_DRESS } from "../../../internal/pogo-stick/POGO_STICK_DRESS";
import { POGO_STICK_REFERENCE } from "../../../internal/pogo-stick/POGO_STICK_REFERENCE";
import { POGO_STICK_UNITS } from "../../../internal/pogo-stick/POGO_STICK_UNITS";
import { createPogoStickArchetype } from "../../../internal/pogo-stick/createPogoStickArchetype";
import { declarePogoStickPart } from "../../../internal/sport-parts/declarePogoStickPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a pogo stick whose tip slides against its spring. */
export namespace AutoMovieArchetypePogoStick {
  /**
   * Declare a pogo stick: a barrel with two footrests and a crossbar, and a
   * shaft with a rubber foot that slides up inside the barrel.
   *
   * The model origin is the moving spring attachment, so the foot stands `leg`
   * below it. Place the origin at that height, not
   * on the ground. The rider faces `+Z`. The barrel hides its spring at every
   * place of the slide, so the spring is no part.
   *
   * Use `detail: "high"` for rubber grips, ribbed footrests and a rubber foot with a tread.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePogoStick.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePogoStick.Affordance,
    AutoMovieArchetypePogoStick.Dimension
  > {
    const { detail, ...stick } = params;
    return dressModel(
      createPogoStickArchetype(stick, seed),
      detail,
      POGO_STICK_DRESS,
    );
  }

  /**
   * Places and controls:
   *
   * - `tip`: the shaft's slide along `+Y`, from the unloaded foot up to
   *   `compression`.
   * - `leftGrip` and `rightGrip`: the crossbar's halves; `+X` is the rider's
   *   left.
   * - `leftPedal` and `rightPedal`: the footrests' upper faces.
   */
  export type Affordance = "tip" | "leftGrip" | "rightGrip" | "leftPedal" | "rightPedal";

  /**
   * The measurements, metres except where stated:
   *
   * - `leg`: the spring attachment above the ground with the spring unloaded.
   * - `compression`: the farthest the tip slides into the barrel.
   * - `stemLength`: the handle above the spring attachment.
   * - `barrelDiameter`: the barrel and the stem above it.
   * - `shaftDiameter`: the sliding shaft inside the barrel.
   * - `boreDiameter`: the barrel's hollow the shaft slides in; an estimated 1.1
   *   times the shaft when absent.
   * - `footHeight`: the rubber foot under the shaft.
   * - `footDiameter`: the rubber foot across.
   * - `handleWidth`: the crossbar from end to end.
   * - `handleDiameter`: the crossbar across.
   * - `gripLength`: what one hand takes of the crossbar, from its end inward; an
   *   estimated 0.275 of its width when absent.
   * - `pedalLength`: one footrest outward from the barrel.
   * - `pedalDepth`: a footrest from back to front.
   * - `pedalThickness`: a footrest from top to bottom.
   * - `mass`: the whole stick, kilograms.
   */
  export type Dimension =
    | "leg"
    | "compression"
    | "stemLength"
    | "barrelDiameter"
    | "shaftDiameter"
    | "boreDiameter"
    | "footHeight"
    | "footDiameter"
    | "handleWidth"
    | "handleDiameter"
    | "gripLength"
    | "pedalLength"
    | "pedalDepth"
    | "pedalThickness"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `barrel`: the barrel and the stem over it.
   * - `grips`: the crossbar and the footrests.
   * - `shaft`, `foot`: each its own.
   */
  export type Colored = "barrel" | "grips" | "shaft" | "foot";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = POGO_STICK_COLORS;

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends
      Record<Exclude<Dimension, "boreDiameter" | "gripLength">, number>,
      Partial<Record<"boreDiameter" | "gripLength", number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `pogoStick`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    POGO_STICK_UNITS;

  /** One layout to pass to {@link create}. Its sizes are estimates. */
  export const REFERENCE: Readonly<
    Record<Exclude<Dimension, "boreDiameter" | "gripLength">, number>
  > =
    POGO_STICK_REFERENCE;

  /** A pogo stick as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a pogo stick as one part exposing `tip`, `leftGrip`, `rightGrip`, `leftPedal`, `rightPedal` and `foot`. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePogoStickPart(params);
  }
}
