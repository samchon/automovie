import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerMotion,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
} from "@automovie/interface";
import { mkdir, realpath, writeFile } from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import { importProductionModule } from "../production/imports/importProductionModule";

/**
 * Write a physical playback archive and its descriptive manifest.
 *
 * @todo It simulates a performance of the old engine alone, and one wrong declaration ends
 *   it. A module that states a staging waits for an archive of the staged motion with its
 *   loose bodies, whose manifest then states the findings.
 */
export async function runProductionPhysics(
  root: string,
  options: AutoMovieHostPhysics.IInput,
): Promise<
  IAutoMovieResult<
    string,
    IAutoMovieCompilerMotion.IFinding | IAutoMovieCompilerLocated<IAutoMoviePhysicalPlaybackError>,
    IAutoMoviePhysicalSimulation.IPrefix | null
  >
> {
  const { file, destination, maximumBytes } = options;
  const directory: string = await realpath(root);
  const entry: string = await realpath(path.resolve(directory, file));
  const producer: IPhysicsProducer =
    await importProductionModule<IPhysicsProducer>(directory, entry);
  if (typeof producer.createSimulation !== "function")
    throw new Error("Input module must export createSimulation().");
  const input: AutoMovieHostPhysics.ISimulation = await producer.createSimulation();
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  let archive: ReturnType<IAutoMovieCompilerMotion["physics"]["encodeSimulation"]>;
  try {
    const submitted: ReturnType<AutoMovieCompiler["replace"]> =
      compiler.replace(input.declarations);
    if (!submitted.success) return { ...submitted, value: null };
    archive = compiler.motion.physics.encodeSimulation(
      input.performance,
      input.window,
      maximumBytes ?? MEMORY_BUDGET_BYTES,
    );
    if (!archive.success) return archive;
  } finally {
    compiler.close();
  }
  const { bytes, header }: IAutoMovieCompilerMotion.IArchive = archive.value;
  const output: string = path.resolve(root, destination);
  const manifest: string = JSON.stringify(
    {
      identity: header.identity,
      protocol: header.protocol,
      duration: header.end,
      rate: header.rate,
      bytes: bytes.length,
    },
    null,
    2,
  );
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, bytes);
  await writeFile(`${output}.json`, manifest, "utf8");
  return { ...archive, value: manifest };
}

interface IPhysicsProducer {
  createSimulation?: () =>
    | AutoMovieHostPhysics.ISimulation
    | Promise<AutoMovieHostPhysics.ISimulation>;
}
