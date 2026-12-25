import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { IHumanoidSurfaceFrame } from "../humanoid-surfaces/IHumanoidSurfaceFrame";

/** The palms and all other shared surfaces of a person. */
export interface IFigurePalms {
  /** Each region in the frame of its bone, or `null` where they could not be resolved. */
  readonly regions: Readonly<Record<string, IHumanoidSurfaceFrame>> | null;

  /** Why there are none. */
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}
