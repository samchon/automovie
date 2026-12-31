import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
  IAutoMovieDressingSurface,
  IAutoMovieGarmentCoverage,
} from "@automovie/interface";

import { declareCoverage } from "../../internal/primitives/dressing/declareCoverage";
import { declareDressing } from "../../internal/primitives/dressing/declareDressing";
import { declareLayer } from "../../internal/primitives/dressing/declareLayer";
import { declareSurface } from "../../internal/primitives/dressing/declareSurface";

/** Ordered layers worn together on any wearer, including a stated surface, a person or a part-model. */
export namespace AutoMovieArchetypeDressing {
  /** One garment occurrence with its supports, placement, fabric and clearance. */
  export type ILayer = IAutoMovieDressing.ILayer;

  /** Offset from a named landmark on the selected wearer. */
  export type ILandmark = IAutoMovieDressing.ILandmark;

  /** Regions and permitted standoff on the wearer. */
  export type ICoverage = IAutoMovieGarmentCoverage;

  /** One region that named layers must cover. */
  export type IRegion = IAutoMovieGarmentCoverage.IRegion;

  /** Skin bounds within one required region. */
  export type IRegionPart = IAutoMovieGarmentCoverage.IPart;

  /** One plane bounding a region across a way between joint names. */
  export type IBound = IAutoMovieGarmentCoverage.IBound;

  /** An explicit neutral wearer surface with optional landmarks and sections. */
  export type ISurface = IAutoMovieDressingSurface;

  /** Ordered layer groups and wearer options; nested arrays keep their order. */
  export interface IStack extends Omit<IAutoMovieDressing, "type" | "location" | "layers"> {
    /** Each entry is one layer or a group already ordered from the skin outward. */
    readonly layers: readonly (IAutoMovieDressing.ILayer | readonly IAutoMovieDressing.ILayer[])[];
  }

  /** Declare one garment occurrence on a dressing wearer without resolving the referenced cut. */
  export function layer<Layer extends IAutoMovieDressing.ILayer>(params: Layer): Layer {
    return declareLayer(params);
  }

  /** Declare an ordered dressing over any admitted wearer. */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IStack,
  ): IAutoMovieDressing {
    return declareDressing(location, params);
  }

  /** Declare coverage regions and the permitted standoff range along the skin normal. */
  export function coverage(params: IAutoMovieGarmentCoverage): IAutoMovieGarmentCoverage {
    return declareCoverage(params);
  }

  /** Declare an explicit wearer surface in its neutral state and metres. */
  export function surface(
    params: Omit<IAutoMovieDressingSurface, "type">,
  ): IAutoMovieDressingSurface {
    return declareSurface(params);
  }
}
