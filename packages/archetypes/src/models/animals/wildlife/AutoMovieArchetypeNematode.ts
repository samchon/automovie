import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { NEMATODE_BUILD } from "../../../internal/nematode-geometry/NEMATODE_BUILD";
import { NEMATODE_COLORS } from "../../../internal/nematode-geometry/NEMATODE_COLORS";
import { NEMATODE_REFERENCE } from "../../../internal/nematode-geometry/NEMATODE_REFERENCE";
import { NEMATODE_UNITS } from "../../../internal/nematode-geometry/NEMATODE_UNITS";
import { createNematodeArchetype } from "../../../internal/nematode-geometry/createNematodeArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareNematodePart } from "../../../internal/animal-parts/declareNematodePart";

/** Declares a large roundworm as a chain of links. */
export namespace AutoMovieArchetypeNematode {
  /**
   * Declare a roundworm lying straight on the floor, thickest in the middle
   * and tapering to both ends.
   *
   * The head's tip is at the origin and the body runs along `-Z`, as a body
   * wave reads a chain. The size of the reference is that of a large parasitic
   * roundworm, visible without a lens; state smaller sizes for a soil nematode.
   * Each link lies on the floor, so a thin end does not hang in the air.
   * `build` states the taper and with it the number of links.
   *
   * @param params Source location, optional scene ID, the measurements and what
   *   the worm is made to.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeNematode.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeNematode.Affordance,
    AutoMovieArchetypeNematode.DrawKey
  > {
    return createNematodeArchetype(params, seed);
  }

  /**
   * Places and controls:
   *
   * - `segment1` to the last `segment<n>`: the hinge ahead of each link but the
   *   first, about `+Y`, the build's `bend` either way. The first link rides the
   *   root.
   */
  export type Affordance = `segment${number}`;

  /**
   * The measurements, metres except where stated:
   *
   * - `length`: from the head's tip to the tail's.
   * - `diameter`: the body at its thickest.
   * - `mass`: the whole worm, kilograms.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "mass";

  /** Measurements and structural counts checked by the model draw. */
  export type DrawKey = Dimension | "links";

  /** Source location, optional scene ID and the measurements. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `nematode`. */
    id?: string;

    /** What the worm is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a color of its own: the whole worm. */
  export type Colored = "body";

  /** What a roundworm is made to, beside its measurements. */
  export interface IBuild {
    /**
     * Each link's thickness from head to tail, a share of the most. Their number
     * is the number of links.
     *
     * @minItems 1
     */
    taper: readonly number[];

    /** The turn of each hinge to either side, degrees. */
    bend: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = NEMATODE_BUILD;

  /** The authored colors of the roundworm whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = NEMATODE_COLORS;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<DrawKey, AutoMovieModelUnit>> =
    NEMATODE_UNITS;

  /** One layout to pass to {@link create}. Its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    NEMATODE_REFERENCE;

  /** Parameters for the pure declarative nematode part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly taper?: readonly number[];
    readonly bend?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable nematode part assembly as a tapered articulated chain. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareNematodePart(params);
  }
}
