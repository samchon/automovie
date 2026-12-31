import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import { FABRIC_PRESETS } from "../../internal/primitives/garment-fabric/FABRIC_PRESETS";
import { FABRIC_SOURCES } from "../../internal/primitives/garment-fabric/FABRIC_SOURCES";
import { declareFabric } from "../../internal/primitives/garment-fabric/declareFabric";

/** Specimen densities with replaceable ESTIMATE values for linear cloth properties. */
export namespace AutoMovieArchetypeGarmentFabric {
  /** Published specimen cloth. */
  export type Preset =
    | "ribKnit"
    | "interlock"
    | "blackDenim"
    | "swimKnit"
    | "ponteRoma"
    | "lightweightPolyester";

  /** A preset with replaceable measured or estimated properties. */
  export interface IParams extends Partial<IAutoMovieGarmentFabric> {
    readonly preset: Preset;
  }

  /** Published specimen cloth parameters. */
  export const PRESETS: Readonly<Record<Preset, IAutoMovieGarmentFabric>> =
    FABRIC_PRESETS;

  /** Measured and estimated sources for the published cloth parameters. */
  export const SOURCES = FABRIC_SOURCES;

  /** Supply the result as a piece's fabric, or use its density and remaining fields on the garment. */
  export function declare(params: IParams): IAutoMovieGarmentFabric {
    return declareFabric(params);
  }
}
