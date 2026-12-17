import {
  AutoMovieCorePhysicalPlayback,
  AutoMovieCorePhysicalSimulation,
} from "@automovie/core";
import type {
  IAutoMoviePhysicalCoupledTargetError,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationError,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieResult,
} from "@automovie/interface";
import { mkdir, realpath, writeFile } from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { importProductionModule } from "../production/imports/importProductionModule";

/** Write a physical playback archive and its descriptive manifest. */
export async function runProductionPhysics(
  root: string,
  options: AutoMovieHostPhysics.IInput,
): Promise<
  IAutoMovieResult<
    string,
    | IAutoMoviePhysicalCoupledTargetError
    | IAutoMoviePhysicalPlaybackError
    | IAutoMoviePhysicalSimulationError,
    IAutoMoviePhysicalSimulation.IPrefix | null
  >
> {
  const { file, destination, maximumBytes } = options;
  const directory: string = await realpath(root);
  const entry: string = await realpath(path.resolve(directory, file));
  const producer: IPhysicsProducer =
    await importProductionModule<IPhysicsProducer>(directory, entry);
  if (typeof producer.createPhysicalInput !== "function")
    throw new Error("Input module must export createPhysicalInput().");
  const input: IAutoMoviePhysicalSimulationInput.IInput =
    await producer.createPhysicalInput();
  const result: IAutoMovieResult<
    IAutoMoviePhysicalSimulation,
    IAutoMoviePhysicalCoupledTargetError | IAutoMoviePhysicalSimulationError,
    IAutoMoviePhysicalSimulation.IPrefix | null
  > = await AutoMovieCorePhysicalSimulation.compute(input);
  if (!result.success) return result;
  const simulation: IAutoMoviePhysicalSimulation = result.value;
  const archive: IAutoMovieResult<
    Uint8Array<ArrayBuffer>,
    IAutoMoviePhysicalPlaybackError,
    null
  > = await AutoMovieCorePhysicalPlayback.encode(
    simulation.cache,
    maximumBytes ?? 268_435_456,
  );
  if (!archive.success)
    return {
      ...archive,
      value: {
        rate: simulation.cache.rate,
        end: simulation.cache.end,
        frames: simulation.cache.frames,
      },
    };
  const bytes: Uint8Array<ArrayBuffer> = archive.value;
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
  return { success: true, value: manifest };
}

interface IPhysicsProducer {
  createPhysicalInput?: () =>
    | IAutoMoviePhysicalSimulationInput.IInput
    | Promise<IAutoMoviePhysicalSimulationInput.IInput>;
}
