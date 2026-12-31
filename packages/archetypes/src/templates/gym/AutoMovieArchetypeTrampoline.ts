import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelValue, IAutoMovieModelYieldSheet, IAutoMoviePartAssembly } from "@automovie/interface";
import type { PartMeasure } from "../../internal/templates/gym-apparatus/animal-parts/PartMeasure";
import { declareTrampolinePart } from "../../internal/templates/gym-apparatus/gym-parts/declareTrampolinePart";
import { TRAINING_COLORS } from "../../internal/templates/gym-apparatus/training-apparatus/TRAINING_COLORS";
import { TRAMPOLINE_BANDS } from "../../internal/templates/gym-apparatus/training-apparatus/TRAMPOLINE_BANDS";
import { TRAMPOLINE_UNITS } from "../../internal/templates/gym-apparatus/training-apparatus/TRAMPOLINE_UNITS";

/** A trampoline to jump on: a gymnastics or garden bed that springs hold in a frame on legs. */
export namespace AutoMovieArchetypeTrampoline {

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
    extends Partial<Record<Dimension, number>> {
    readonly detail?: "low" | "high";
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
