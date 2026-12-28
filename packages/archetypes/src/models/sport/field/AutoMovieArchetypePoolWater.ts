import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { POOL_WATER_UNITS } from "../../../internal/field-and-court/POOL_WATER_UNITS";
import { declarePoolWaterPart } from "../../../internal/sport-parts/declarePoolWaterPart";
import { createPoolWaterArchetype } from "../../../internal/field-and-court/createPoolWaterArchetype";

/** The water of a swimming pool. */
export namespace AutoMovieArchetypePoolWater {
  /**
   * A rectangular pool water surface at local Y = 0, with positive Y up. The
   * translucent material shows limbs below the swimming plane. The `water`
   * affordance gives a placement reader the same plane and extents.
   *
   * @param params Surface dimensions, in metres, and model id.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypePoolWater.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<"water", AutoMovieArchetypePoolWater.Dimension> {
    return createPoolWaterArchetype(params, seed);
  }

  /** The separate width and length axes of the rectangle. */
  export type Dimension = "width" | "length";

  /** Positive spans of the water surface and its optional model id. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<"water", string>>>;
    width: number;
    length: number;

    /** Model id. Defaults to `poolWater`. */
    id?: string;
  }

  /** Both horizontal spans are measured in metres. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = POOL_WATER_UNITS;

  /** Reference surface dimensions in metres. */
  export const REFERENCE = { width: 10, length: 25 } as const;

  /** A rectangular pool water surface as one part, metres. */
  export interface IPartParams {
    readonly width?: PartMeasure;
    readonly length?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<"water", string>>>;
  }

  /**
   * Declare a rectangular pool water surface at `y = 0`.
   *
   * Exposes `water`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declarePoolWaterPart(params);
  }
}
