import {
  AutoMovieEnginePhysicalPlayback,
  AutoMovieEnginePhysicalSimulation,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";
import { mkdir, realpath, writeFile } from "node:fs/promises";
import * as path from "node:path";

import { importProductionModule } from "../internal/production/imports/importProductionModule";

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
    const [file, destination, limit, ...extra]: readonly string[] = args;
    if (!file || !destination || extra.length !== 0)
      throw new Error(
        "Usage: automovie physics <input-module.ts> <output.amphys> [maximum-bytes]",
      );
    const directory: string = await realpath(root);
    const entry: string = await realpath(path.resolve(directory, file));
    const producer: IPhysicsProducer =
      await importProductionModule<IPhysicsProducer>(directory, entry);
    if (typeof producer.createPhysicalInput !== "function")
      throw new Error("Input module must export createPhysicalInput().");
    const input: IAutoMoviePhysicalSimulationInput.IInput =
      await producer.createPhysicalInput();
    const simulation: IAutoMoviePhysicalSimulation =
      await AutoMovieEnginePhysicalSimulation.compute(input);
    const bytes: Uint8Array = await AutoMovieEnginePhysicalPlayback.encode(
      simulation.cache,
      Number(limit ?? 268_435_456),
    );
    const output: string = path.resolve(root, destination);
    const manifest: string = JSON.stringify(
      {
        identity: simulation.cache.identity,
        protocol: simulation.cache.protocol,
        duration: simulation.cache.end,
        rate: simulation.cache.rate,
        bytes: bytes.length,
      },
      null,
      2,
    );
    await mkdir(path.dirname(output), { recursive: true });
    await writeFile(output, bytes);
    await writeFile(`${output}.json`, manifest, "utf8");
    return manifest;
  }
}

interface IPhysicsProducer {
  createPhysicalInput?: () =>
    | IAutoMoviePhysicalSimulationInput.IInput
    | Promise<IAutoMoviePhysicalSimulationInput.IInput>;
}
