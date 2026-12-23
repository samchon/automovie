import type {
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerMotion,
  IAutoMovieDeclaration,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
} from "@automovie/interface";

import { runProductionPhysics } from "../internal/physics/runProductionPhysics";

/** Node host for precomputing physical playback for a production. */
export namespace AutoMovieHostPhysics {
  /** The complete module and the simulation window selected for publication. */
  export interface ISimulation {
    readonly declarations: readonly IAutoMovieDeclaration[];
    readonly performance: string;
    /** Zero-based index in the performance's simulation windows. */
    readonly window: number;
  }

  /** Paths relative to the production and optional archive size limit. */
  export interface IInput {
    file: string;
    destination: string;
    maximumBytes?: number;
  }

  /**
   * Load a production's `createSimulation` export and write a playback
   * archive.
   *
   * Resolve the paths from the production root. The byte limit defaults to half
   * of the memory that was available when the process started.
   *
   * @param root The production directory.
   * @param options Input module, output path and archive size limit.
   * @returns The written JSON manifest, or available completed frames and findings.
   * @throws If the arguments, module loading or file writes fail.
   */
  export async function run(
    root: string,
    options: IInput,
  ): Promise<
    IAutoMovieResult<
      string,
      IAutoMovieCompilerMotion.IFinding | IAutoMovieCompilerLocated<IAutoMoviePhysicalPlaybackError>,
      IAutoMoviePhysicalSimulation.IPrefix | null
    >
  > {
    return runProductionPhysics(root, options);
  }
}
