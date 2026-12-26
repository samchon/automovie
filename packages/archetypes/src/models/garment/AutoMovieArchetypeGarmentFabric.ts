import type { IAutoMovieGarmentFabric } from "@automovie/interface";

import { FABRIC_PRESETS } from "../../internal/garment-fabric/FABRIC_PRESETS";
import { FABRIC_SOURCES } from "../../internal/garment-fabric/FABRIC_SOURCES";
import { declareFabric } from "../../internal/garment-fabric/declareFabric";

/** Specimen densities with replaceable ESTIMATE values for linear cloth properties. */
export namespace AutoMovieArchetypeGarmentFabric {
  export type Preset = "ribKnit" | "interlock" | "blackDenim" | "swimKnit" | "ponteRoma" | "lightweightPolyester";

  export interface IParams extends Partial<IAutoMovieGarmentFabric> {
    readonly preset: Preset;
  }

  export const PRESETS: Readonly<Record<Preset, IAutoMovieGarmentFabric>> = FABRIC_PRESETS;
  export const SOURCES = FABRIC_SOURCES;

  /** Supply the result as a piece's fabric, or use its density and remaining fields on the garment. */
  export function declare(params: IParams): IAutoMovieGarmentFabric {
    return declareFabric(params);
  }
}
