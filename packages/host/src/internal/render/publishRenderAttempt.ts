import * as fs from "node:fs/promises";

import { readErrorCode } from "../file/readErrorCode";
import type { IPublishRenderAttemptPaths } from "./IPublishRenderAttemptPaths";

/**
 * Installs the approved film, its control channels when the attempt drew them,
 * and then its report. Until that last rename, undo each completed move
 * independently. List any original that cannot return in `retained` so the
 * caller can clean up the candidates without removing those originals.
 *
 * An attempt without control channels leaves a former `controls/` folder where
 * it is; its record's film digest then differs from the new report's
 * `source.sha256`, which is how a reader tells it is stale.
 */
export async function publishRenderAttempt(
  paths: IPublishRenderAttemptPaths,
  retained: string[] = [],
): Promise<void> {
  function keep(from: string, to: string): Promise<boolean> {
    return fs
      .rename(from, to)
      .then(() => true)
      .catch((error: unknown): false => {
        if (readErrorCode(error) !== "ENOENT") throw error;
        return false;
      });
  }
  const kept: boolean = await keep(paths.video, paths.previous);
  let keptControls: boolean = false;
  let installedFilm: boolean = false;
  let installedControls: boolean = false;
  try {
    if (paths.controls !== undefined)
      keptControls = await keep(
        paths.controls.installed,
        paths.controls.previous,
      );
    await fs.rename(paths.candidate, paths.video);
    installedFilm = true;
    if (paths.controls !== undefined) {
      await fs.rename(paths.controls.candidate, paths.controls.installed);
      installedControls = true;
    }
    await fs.rename(paths.pendingReport, paths.report);
  } catch (cause) {
    const failures: unknown[] = [cause];
    const messages: string[] = [String(cause)];
    async function undo(
      from: string,
      to: string,
      original: boolean,
    ): Promise<void> {
      try {
        await fs.rename(from, to);
      } catch (error) {
        failures.push(error);
        if (original) retained.push(from);
        messages.push(
          `Could not move ${from} back to ${to}. ${String(error)}` +
            (original ? ` Recover the original from ${from}.` : ""),
        );
      }
    }
    // Move provisional output out of the public folder even if the original
    // cannot return. Never remove a destination we did not install.
    if (installedFilm) await undo(paths.video, paths.candidate, false);
    if (kept) await undo(paths.previous, paths.video, true);
    if (paths.controls !== undefined) {
      const { installed, candidate, previous } = paths.controls;
      if (installedControls) await undo(installed, candidate, false);
      if (keptControls) await undo(previous, installed, true);
    }
    if (failures.length > 1)
      throw new AggregateError(
        failures,
        messages.join("\n"),
        { cause },
      );
    throw cause;
  }
}
