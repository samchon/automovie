import {
  AutoMovieCompilerMotionLayout,
  AutoMovieCompilerMotionStoring,
} from "@automovie/compiler";
import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { writeFile } from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostPhysics } from "../../physics/AutoMovieHostPhysics";
import { checkInterruption } from "../command/checkInterruption";
import { withHostCompiler } from "../compiler/withHostCompiler";
import { withPublication } from "../publication/withPublication";
import { publishRenderAttempt } from "../render/publishRenderAttempt";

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
  readonly signal?: AbortSignal;
}): Promise<AutoMovieHostPhysics.IResult> {
  const { input, program, output, maximumBytes, root, signal } = props;
  await checkInterruption(signal);
  const errors: AutoMovieHostPhysics.IFinding[] = [];
  const warnings: AutoMovieHostPhysics.IFinding[] = [];
  const compilation = withHostCompiler((compiler) => {
    // The compiler keeps the sound declarations beside a wrong one, so the staging is compiled all the same.
    const replaced = compiler.replace(input.declarations);
    const compiled = compiler.staging.compile({ staging: input.staging });
    for (const answer of [replaced, compiled]) {
      warnings.push(...(answer.warnings ?? []));
      if (!answer.success) errors.push(...answer.errors);
    }
    return compiled.value;
  });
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
      findings: [...errors, ...warnings],
    },
    null,
    2,
  );
  await publishSimulationFiles(
    output,
    stored.value,
    manifest,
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
  root?: string,
  signal?: AbortSignal,
): Promise<void> {
  const folder: string = path.dirname(output);
  const base: string = path.basename(output);
  const manifestPath: string = `${output}.json`;
  const reservation: string = path.join(folder, `.${base}.publish`);
  await withPublication({
    root, output, report: manifestPath, prefix: ".physics-", reservation,
  }, async ({ staging, guard, retained, checkStage }) => {
    const candidate = path.join(staging, base);
    const pendingReport = path.join(staging, `${base}.json`);
    await writeFile(candidate, archiveBytes);
    await writeFile(pendingReport, manifestText, "utf8");
    await checkInterruption(signal);
    await checkStage();
    await publishRenderAttempt({
      candidate, video: output, pendingReport, report: manifestPath, previous: path.join(staging, `${base}.previous`),
    }, retained, guard, signal);
  });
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
