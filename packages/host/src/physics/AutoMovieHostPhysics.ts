import type {
  IAutoMoviePhysicalCoupledTargetError,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationError,
  IAutoMovieResult,
} from "@automovie/interface";

import { runProductionPhysics } from "../internal/physics/runProductionPhysics";

/** Node host for precomputing physical playback for a production. */
export namespace AutoMovieHostPhysics {
  /** Manifest on success or the available simulation prefix on failure. */
  export type IResult = IAutoMovieResult<
    string,
    | IAutoMoviePhysicalCoupledTargetError
    | IAutoMoviePhysicalPlaybackError
    | IAutoMoviePhysicalSimulationError,
    IAutoMoviePhysicalSimulation.IPrefix | null
  >;

  /** Paths relative to the production and optional archive size limit. */
  export interface IInput {
    file: string;
    destination: string;
    maximumBytes?: number;
  }

  /**
   * Load a production's `createPhysicalInput` export and write a playback
   * archive.
   *
   * Resolve the paths from the production root. The byte limit defaults to 256
   * MiB.
   *
   * @param root The production directory.
   * @param options Input module, output path and archive size limit.
   * @returns The written JSON manifest, or available completed frames and findings.
   * @throws If the arguments, module loading or file writes fail.
   */
  export async function run(root: string, options: IInput): Promise<IResult> {
    return runProductionPhysics(root, options);
  }
}
