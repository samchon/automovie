import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareTrampolinePart } from "../../internal/gym-parts/declareTrampolinePart";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { TRAMPOLINE_BANDS } from "../../internal/training-apparatus/TRAMPOLINE_BANDS";
import { TRAMPOLINE_UNITS } from "../../internal/training-apparatus/TRAMPOLINE_UNITS";
import { createTrampolineArchetype } from "../../internal/training-apparatus/createTrampolineArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A trampoline to jump on: a gymnastics or garden bed that springs hold in a frame on legs. */
export namespace AutoMovieArchetypeTrampoline {
  /**
   * A trampoline: a bed hung by springs inside a frame on legs.
   *
   * It stands on the floor with the middle of the bed over the origin, the bed's
   * length along `Z`. `top` is the bed's middle at rest, `+Y` up: a jumper
   * bounces anywhere on it.
   *
   * With its `cloth` measured the bed is a limp sheet, fast along its edges, that gives
   * where it is met. Without it the bed goes down level as a whole by the joint `dip`,
   * which the staging sets, and its springs follow.
   *
   * Use `detail: "high"` for rails with rounded ends and legs on rubber feet.
   *
   * @param params Installed mass, regulation dimensions and source.
   * @param seed Selects unspecified dimensions within their tolerances.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeTrampoline.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTrampoline.Affordance,
    AutoMovieArchetypeTrampoline.Dimension
  > {
    const { detail, ...trampoline } = params;
    return dressModel(
      createTrampolineArchetype(trampoline, seed),
      detail,
      TRAINING_DRESSES.trampoline,
    );
  }

  /**
   * The affordance ids:
   *
   * - `top`: the bed's middle at rest, `+Y` up.
   * - `dip`: without a `cloth`, how far the bed lies below its place at rest, metres.
   * - `leftHemEdge`, `rightHemEdge`, `frontHemEdge`, `backHemEdge`: with a `cloth`, the edges at `+X`,
   *   `-X`, `+Z` and `-Z` along which it is fast.
   */
  export type Affordance = "top" | "dip" | "leftHemEdge" | "rightHemEdge" | "frontHemEdge" | "backHemEdge";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the bed above the floor.
   * - `width`: the bed's, across.
   * - `length`: the bed's, along.
   * - `bedThickness`: the bed's cloth.
   * - `railRadius`: the frame's round rails and legs.
   * - `margin`: from each edge of the bed to the outside of the frame, where the
   *   springs run.
   * - `dip`: how far a bed without a `cloth` goes down at most; to the floor when absent.
   * - `mass`: kilograms.
   */
  export type Dimension = "height" | "width" | "length" | "railRadius" | "margin" | "bedThickness" | "dip" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = TRAMPOLINE_UNITS;

  /** The springs that hold the bed, those at the corners included. */
  export interface ISprings {
    /** Along each long side, at least two. */
    side: number;

    /** Across each end, at least two. */
    end: number;

    /** Radius of a coil, metres; an estimated 0.006 when absent. */
    radius?: number;
  }

  /**
   * The parts that have a color of their own:
   *
   * - `top`, `springs`: each its own.
   * - `frame`: the rails and the legs.
   */
  export type Colored = "springs" | "bed" | "frame";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.trampoline;

  /** The parameters, and any free dimension stated in place of a drawn one. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    mass: number;
    railRadius: number;
    bedThickness: number;

    /** The springs; an estimated 24 a side and 12 an end when absent. */
    springs?: ISprings;

    /**
     * What was measured of the bed in its springs: how the cloth and the springs at its
     * edges give together.
     */
    cloth?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** The model's id, unique in a scene; `trampoline` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    TRAMPOLINE_BANDS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    mass: 125,
    railRadius: 0.035,
    bedThickness: 0.01,
  } as const;

  /** A trampoline as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly springs?: Readonly<{
      /** Along each side, including both corners. At least two, default 24. */
      readonly side?: number;
      /** Across each end, including both corners. At least two, default 12. */
      readonly end?: number;
      /** Radius of a coil in metres, default 0.006. */
      readonly radius?: PartMeasure;
    }>;
    /** Measured bed and spring response. The four hems hold this sheet in place. */
    readonly cloth?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
    readonly hemEdges?: boolean;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a trampoline with individual springs from the moving bed to the four fixed rails.
   *
   * Exposes `top` and, on a measured sheet, four hem edges. A rigid bed exposes `dip` and optional hem edges. The compiler reports a count of springs
   * that cannot stand. Those springs are left out, and all else is declared.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTrampolinePart(params);
  }
}
