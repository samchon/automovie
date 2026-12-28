import {
  AutoMovieCompiler,
  AutoMovieCompilerMotionLayout,
  AutoMovieCompilerMotionStoring,
} from "@automovie/compiler";
import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import * as path from "node:path";
import { types } from "node:util";

import type { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { checkInterruption } from "../command/checkInterruption";
import { readErrorCode } from "../file/readErrorCode";
import type { IPublicationGuard } from "../publication/IPublicationGuard";
import { assertUnlinkedDirectory } from "../publication/assertUnlinkedDirectory";
import { preparePublicationGuard } from "../publication/preparePublicationGuard";
import { verifyPublicationGuard } from "../publication/verifyPublicationGuard";
import { releaseRenderOutput } from "../render/releaseRenderOutput";
import { reserveRenderOutput } from "../render/reserveRenderOutput";

/**
 * Compile a staging and write its motion, with its loose bodies, beside a manifest.
 *
 * A motion that is not all as declared is written like any other, and its findings stand in the
 * manifest and in the answer. A motion that takes more bytes than it may is given back unwritten.
 *
 * @param props.program Identity of the program that compiles. The archive opens under it alone.
 * @param props.signal Stops the work until the first file takes its place.
 */
export async function writeStagedSimulation(props: {
  readonly input: AutoMovieHostPhysics.ISimulation;
  readonly program: string;
  readonly output: string;
  readonly maximumBytes: number;
  readonly root?: string;
  readonly renameFile?: typeof rename;
  readonly signal?: AbortSignal;
}): Promise<AutoMovieHostPhysics.IResult> {
  const { input, program, output, maximumBytes, root, renameFile = rename, signal } = props;
  await checkInterruption(signal);
  const errors: AutoMovieHostPhysics.IFinding[] = [];
  const warnings: AutoMovieHostPhysics.IFinding[] = [];
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({ brands: types });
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
  await publishSimulationFiles(
    output,
    stored.value,
    manifest,
    renameFile,
    root,
    signal,
  );
  return errors.length === 0
    ? { success: true, value: manifest, warnings }
    : { success: false, value: manifest, errors, warnings };
}

/**
 * Stage the archive and manifest in a private sibling directory and commit
 * them under a process-ticket lease, refusing linked parents or destinations
 * modified since staging, restoring any prior archive when installation fails,
 * and keeping staging intact if restore fails.
 */
async function publishSimulationFiles(
  output: string,
  archiveBytes: Uint8Array,
  manifestText: string,
  renameFile: typeof rename,
  root?: string,
  signal?: AbortSignal,
): Promise<void> {
  const folder: string = path.dirname(output);
  const base: string = path.basename(output);
  const manifestPath: string = `${output}.json`;
  const reservation: string = path.join(folder, `.${base}.publish`);
  await assertUnlinkedDirectory(folder, { root, create: true });
  const staging: string = await mkdtemp(path.join(folder, ".physics-"));
  const candidateArchive: string = path.join(staging, base);
  const candidateManifest: string = path.join(staging, `${base}.json`);
  const previousArchive: string = path.join(staging, `${base}.previous`);
  let ticket: string | undefined;
  let keepStaging: boolean = false;
  let primary: unknown;
  let hasPrimary: boolean = false;
  const cleanupErrors: unknown[] = [];
  try {
    ticket = await reserveRenderOutput(staging, reservation, output);
    const publicationGuard: IPublicationGuard = await preparePublicationGuard({
      root,
      parent: folder,
      targets: [output, manifestPath],
    });
    await writeFile(candidateArchive, archiveBytes);
    await writeFile(candidateManifest, manifestText, "utf8");
    await checkInterruption(signal);
    await verifyPublicationGuard(publicationGuard);
    const keptArchive: boolean = await renameFile(output, previousArchive)
      .then((): true => true)
      .catch((error: unknown): false => {
        if (readErrorCode(error) !== "ENOENT") throw error;
        return false;
      });
    try {
      await renameFile(candidateArchive, output);
      await renameFile(candidateManifest, manifestPath);
    } catch (cause) {
      try {
        if (keptArchive) await renameFile(previousArchive, output);
        else await rm(output, { force: true });
      } catch (restoreFailure) {
        keepStaging = keptArchive;
        throw new AggregateError(
          [cause, restoreFailure],
          "Publishing failed and the previous simulation archive could not be restored to " +
            output +
            (keptArchive ? `; it remains at ${previousArchive}` : ""),
          { cause },
        );
      }
      throw cause;
    }
  } catch (error) {
    primary = error;
    hasPrimary = true;
  } finally {
    if (!keepStaging) {
      try {
        await rm(staging, { recursive: true, force: true });
      } catch (error) {
        cleanupErrors.push(error);
      }
    }
    if (ticket !== undefined) {
      try {
        await releaseRenderOutput(reservation, ticket);
      } catch (error) {
        cleanupErrors.push(error);
      }
    }
  }
  if (hasPrimary) {
    if (cleanupErrors.length > 0) {
      throw new AggregateError(
        [primary, ...cleanupErrors],
        "Publishing simulation files and cleanup failed.",
        { cause: primary },
      );
    }
    throw primary;
  }
  if (cleanupErrors.length === 1) throw cleanupErrors[0];
  if (cleanupErrors.length > 1)
    throw new AggregateError(
      cleanupErrors,
      "Cleaning up staged simulation files failed.",
      { cause: cleanupErrors[0] },
    );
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
