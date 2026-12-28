import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { declareIcePatchPart } from "../../../internal/sport-parts/declareIcePatchPart";
import { createIcePatchArchetype } from "../../../internal/sport-implements/createIcePatchArchetype";

/** A level patch of ice with a finite contact surface. */
export namespace AutoMovieArchetypeIcePatch {
  /**
   * Build a rectangular slab centred at the origin. Its upper face lies at
   * local Y=0, its width follows X, and its length follows Z. The slab extends
   * down by its thickness. Place it as a fixed stage prop.
   *
   * @param params The scene identity and the slab's three sizes.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<"top", Dimension> {
    return createIcePatchArchetype(params, seed);
  }

  /** Slab dimensions in metres and its compiler-derived mass in kilograms. */
  export type Dimension = "width" | "length" | "thickness" | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `ice`: the sheet.
   */
  export type Colored = "ice";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.icePatch;

  /** The rectangular footprint and scene identity. */
  export interface IParams {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Unique scene prop id. */
    id?: string;
    /** Extent along X, in metres. */
    width: number;
    /** Extent along Z, in metres. */
    length: number;
    /** Depth below the stage plane, in metres. */
    thickness: number;
  }

  /** Reference slab dimensions in metres. */
  export const REFERENCE = { width: 2, length: 4, thickness: 0.05 } as const;

  /** A level ice patch as one part, metres and kilograms. */
  export interface IPartParams {
    readonly width?: PartMeasure;
    readonly length?: PartMeasure;
    readonly thickness?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a level rectangular slab of freshwater ice with its upper surface at `y = 0`.
   *
   * Exposes `top`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareIcePatchPart(params);
  }
}
