import { realpath } from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import { awaitProductionLoad } from "../production/imports/awaitProductionLoad";
import { importProductionModule } from "../production/imports/importProductionModule";
import { readProductionSdkIdentity } from "../production/imports/readProductionSdkIdentity";
import { writeStagedSimulation } from "./writeStagedSimulation";

/** Write the motion of the staging that a module returns, beside a manifest that describes it. */
export async function runProductionPhysics(
  root: string,
  options: AutoMovieHostPhysics.IInput,
): Promise<AutoMovieHostPhysics.IResult> {
  const { file, destination, maximumBytes, signal } = options;
  if (
    maximumBytes !== undefined &&
    (!Number.isSafeInteger(maximumBytes) || maximumBytes <= 0)
  )
    throw new RangeError("maximumBytes must be a positive safe integer.");
  const directory: string = await realpath(root);
  const entry: string = await realpath(path.resolve(directory, file));
  const producer: IPhysicsProducer =
    await importProductionModule<IPhysicsProducer>(
      directory,
      entry,
      undefined,
      signal,
    );
  const { createSimulation }: IPhysicsProducer = producer;
  if (typeof createSimulation !== "function")
    throw new Error("Input module must export createSimulation().");
  return writeStagedSimulation({
    input: await awaitProductionLoad(
      signal,
      async (): Promise<AutoMovieHostPhysics.ISimulation> => createSimulation(),
    ),
    program: JSON.stringify([
      await readProductionSdkIdentity(root, "process"),
      process.version,
      process.platform,
      process.arch,
    ]),
    output: path.resolve(root, destination),
    root,
    maximumBytes: maximumBytes ?? MEMORY_BUDGET_BYTES,
    signal,
  });
}

interface IPhysicsProducer {
  createSimulation?: () =>
    | AutoMovieHostPhysics.ISimulation
    | Promise<AutoMovieHostPhysics.ISimulation>;
}
