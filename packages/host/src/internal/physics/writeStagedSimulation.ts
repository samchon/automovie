import {
  AutoMovieCompiler,
  AutoMovieCompilerMotionLayout,
  AutoMovieCompilerMotionStoring,
} from "@automovie/compiler";
import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { readErrorCode } from "../file/readErrorCode";

/**
 * Compile a staging and write its motion, with its loose bodies, beside a manifest.
 *
 * A motion that is not all as declared is written like any other, and its findings stand in the
 * manifest and in the answer. A motion that takes more bytes than it may is given back unwritten.
 *
 * @param props.program Identity of the program that compiles. The archive opens under it alone.
 */
export async function writeStagedSimulation(props: {
  readonly input: AutoMovieHostPhysics.ISimulation;
  readonly program: string;
  readonly output: string;
  readonly maximumBytes: number;
}): Promise<AutoMovieHostPhysics.IResult> {
  const { input, program, output, maximumBytes } = props;
  const errors: AutoMovieHostPhysics.IFinding[] = [];
  const warnings: AutoMovieHostPhysics.IFinding[] = [];
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  let compiled: ReturnType<AutoMovieCompiler["staging"]["compile"]>;
  try {
    // The compiler keeps the sound declarations beside a wrong one, so the staging is compiled all the same.
    for (
      const answer of
      [
        compiler.replace(input.declarations),
        (compiled = compiler.staging.compile({ staging: input.staging })),
      ]
    ) {
      warnings.push(...(answer.warnings ?? []));
      if (!answer.success) errors.push(...answer.errors);
    }
  } finally {
    compiler.close();
  }
  const { value: compilation } = compiled;
  if (compilation === null)
    return { success: false, value: null, errors, warnings };
  const stored: ReturnType<typeof AutoMovieCompilerMotionStoring.store> =
    AutoMovieCompilerMotionStoring.store({
      compilation,
      identity: program,
      maximumBytes,
    });
  warnings.push(...(stored.warnings ?? []));
  if (!stored.success)
    return {
      success: false,
      value: compilation,
      errors: [...errors, ...stored.errors],
      warnings,
    };

  const { motion } = compilation;
  const manifest: string = JSON.stringify(
    {
      identity: motion.digest,
      protocol: AutoMovieCompilerMotionLayout.read({ identity: program }).value,
      program,
      duration: motion.interval.end - motion.interval.start,
      loose: listLoose(motion),
      bytes: stored.value.length,
      findings: errors,
    },
    null,
    2,
  );
  await publishSimulationFiles(output, stored.value, manifest);
  return errors.length === 0
    ? { success: true, value: manifest, warnings }
    : { success: false, value: manifest, errors, warnings };
}

/**
 * Stage the archive and manifest in a private sibling directory and commit
 * them with renames, restoring any prior archive when installation fails.
 */
async function publishSimulationFiles(
  output: string,
  archiveBytes: Uint8Array,
  manifestText: string,
): Promise<void> {
  const folder: string = path.dirname(output);
  const base: string = path.basename(output);
  const manifestPath: string = `${output}.json`;
  await mkdir(folder, { recursive: true });
  const staging: string = await mkdtemp(path.join(folder, ".physics-"));
  const candidateArchive: string = path.join(staging, base);
  const candidateManifest: string = path.join(staging, `${base}.json`);
  const previousArchive: string = path.join(staging, `${base}.previous`);
  try {
    await writeFile(candidateArchive, archiveBytes);
    await writeFile(candidateManifest, manifestText, "utf8");
    const keptArchive: boolean = await rename(output, previousArchive)
      .then((): true => true)
      .catch((error: unknown): false => {
        if (readErrorCode(error) !== "ENOENT") throw error;
        return false;
      });
    try {
      await rename(candidateArchive, output);
      await rename(candidateManifest, manifestPath);
    } catch (cause) {
      try {
        if (keptArchive) await rename(previousArchive, output);
        else await rm(output, { force: true });
      } catch (restoreFailure) {
        throw new AggregateError(
          [cause, restoreFailure],
          "Publishing failed and the previous simulation archive could not be restored to " +
            output,
        );
      }
      throw cause;
    }
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}

/** What each stored block of a loose part says of itself. */
function listLoose({ bodies }: IAutoMovieStagedMotion): readonly object[] {
  return bodies.flatMap(({ id, loose }) =>
    loose.map(({ part, interval, step, points, error, depth }) => ({
      body: id,
      part,
      interval,
      step,
      points,
      error,
      depth,
    })),
  );
}
