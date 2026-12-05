import { runProductionPhysics } from "../internal/physics/runProductionPhysics";

/** Node host for precomputing physical playback for a production. */
export namespace AutoMovieCliPhysics {
  /**
   * Load a production's `createPhysicalInput` export and write a playback
   * archive.
   *
   * Resolve the paths from the production root. The byte limit defaults to 256
   * MiB. Return the JSON manifest written beside the archive.
   */
  export async function run(
    root: string,
    args: readonly string[],
  ): Promise<string> {
    return runProductionPhysics(root, args);
  }
}
