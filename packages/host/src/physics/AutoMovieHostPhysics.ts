import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerStaging,
  IAutoMovieDeclaration,
  IAutoMovieResult,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";


/** Node host for precomputing physical playback for a production. */
export namespace AutoMovieHostPhysics {
  /** The complete module and the staging whose motion is written, with its loose bodies. */
  export interface ISimulation {
    readonly declarations: readonly IAutoMovieDeclaration[];
    readonly staging: IAutoMovieCompilerStaging.IRequest["staging"];
  }

  /** What is not as it was asked. */
  export type IFinding =
    | IAutoMovieCompilerFinding
    | IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">;

  /**
   * The written manifest.
   *
   * A failure has the manifest all the same when the motion was written with findings, and the
   * motion when that takes more bytes than it may.
   */
  export type IResult = IAutoMovieResult<
    string,
    IFinding,
    string | IAutoMovieStagingCompilation | null
  >;

  /** Paths relative to the production and optional archive size limit. */
  export interface IInput {
    file: string;
    destination: string;
    maximumBytes?: number;

    /** Stops the work before the archive takes its place, and keeps the former one. */
    signal?: AbortSignal;
  }

  /**
   * Load a production's `createSimulation` export and write the motion of its
   * staging, with the loose bodies, as a playback archive.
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
    const { runProductionPhysics } = await import(
      "../internal/physics/runProductionPhysics"
    );
    return runProductionPhysics(root, options);
  }
}
