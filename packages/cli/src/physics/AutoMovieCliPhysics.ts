import { runProductionPhysics } from "../internal/physics/runProductionPhysics";

/** Node host for precomputing physical playback for a production. */
export namespace AutoMovieCliPhysics {
  /**
   * Load an authored `createPhysicalInput` export and write a playback archive.
   *
   * The arguments are an input module, an archive path and an optional maximum
   * byte count. Relative paths resolve from the production root. The default
   * limit is 256 MiB. A JSON file beside the archive describes its simulation
   * identity, timebase and byte size.
   *
   * @param root The production directory.
   * @param args The arguments after `automovie physics`.
   * @returns The JSON text written beside the completed archive.
   * @throws If the arguments, authored module, simulation or file writes fail.
   */
  export async function run(
    root: string,
    args: readonly string[],
  ): Promise<string> {
    return runProductionPhysics(root, args);
  }
}
