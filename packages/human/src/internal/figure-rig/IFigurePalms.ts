import type { IAutoMovieCompilerRegistry, IAutoMovieHumanoidSurfaces, IAutoMovieModelReader } from "@automovie/interface";

/** The palms of a person as the shared surfaces of a body have them. */
export interface IFigurePalms {
  /** The region of each palm in the frame of its hand, or `null` where they could not be resolved. */
  readonly regions: Readonly<Record<"left" | "right", IAutoMovieHumanoidSurfaces.IFrame>> | null;

  /** Why there are none. */
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}
