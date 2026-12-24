import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerStaging,
  IAutoMovieDeclaration,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
  IAutoMovieStagingCompilation,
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

  /** The complete module and the staging whose motion is written, with its loose bodies. */
  export interface IStagedSimulation {
    readonly declarations: readonly IAutoMovieDeclaration[];
    readonly staging: IAutoMovieCompilerStaging.IRequest["staging"];
  }

  /** What is not as it was asked. */
  export type IFinding =
    | IAutoMovieCompilerMotion.IFinding
    | IAutoMovieCompilerLocated<IAutoMoviePhysicalPlaybackError>
    | IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">;

  /**
   * The written manifest.
   *
   * A failure of a performance has the frames that were completed. One of a staging has the
   * manifest all the same when its motion was written with findings, and the motion when that
   * takes more bytes than it may.
   */
  export type IResult = IAutoMovieResult<
    string,
    IFinding,
    string | IAutoMoviePhysicalSimulation.IPrefix | IAutoMovieStagingCompilation | null
  >;

  /** Paths relative to the production and optional archive size limit. */
  export interface IInput {
    file: string;
    destination: string;
    maximumBytes?: number;
  }

  /**
   * Load a production's `createSimulation` export and write a playback
   * archive. It returns a simulation of a performance, or a staging.
   *
   * Resolve the paths from the production root. The byte limit defaults to half
   * of the memory that was available when the process started.
   *
   * @param root The production directory.
   * @param options Input module, output path and archive size limit.
   * @returns The written JSON manifest, or the findings with what there is without it.
   * @throws If the arguments, module loading or file writes fail.
   */
  export async function run(
    root: string,
    options: IInput,
  ): Promise<IResult> {
    return runProductionPhysics(root, options);
  }
}
