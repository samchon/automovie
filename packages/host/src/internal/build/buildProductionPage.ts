import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostBuild } from "../../build/AutoMovieHostBuild";
import { checkInterruption } from "../command/checkInterruption";
import { readErrorCode } from "../file/readErrorCode";
import { planPageBuildOptions } from "../page/planPageBuildOptions";
import { planPageResolveOptions } from "../page/planPageResolveOptions";
import type { IPublicationGuard } from "../publication/IPublicationGuard";
import { assertUnlinkedDirectory } from "../publication/assertUnlinkedDirectory";
import { preparePublicationGuard } from "../publication/preparePublicationGuard";
import { verifyPublicationGuard } from "../publication/verifyPublicationGuard";
import { releaseRenderOutput } from "../render/releaseRenderOutput";
import { reserveRenderOutput } from "../render/reserveRenderOutput";
import { createPositionPagePlugin } from "../source-position/createPositionPagePlugin";

/**
 * Build the production page with its own Vite configuration into a private
 * sibling staging folder, swapping it over the published output only after
 * the build succeeds so a failed build never destroys the earlier output.
 */
export async function buildProductionPage(
  props: AutoMovieHostBuild.IBuildInput,
): Promise<void> {
  const vite: IVite = props.vite as IVite;
  const outDir: string = await resolveBuildOutDir(vite, props.root);
  const destination: string = path.resolve(props.root, outDir);
  const parent: string = path.dirname(destination);
  await assertUnlinkedDirectory(parent, { root: props.root, create: true });
  const staging: string = await fs.mkdtemp(path.join(parent, ".build-"));
  const candidate: string = path.join(staging, "out");
  const previous: string = path.join(staging, "previous");
  const reservation: string = path.join(
    parent,
    `.${path.basename(destination)}.build-publish`,
  );
  let ticket: string | undefined;
  let keepStaging: boolean = false;
  let primary: unknown;
  let hasPrimary: boolean = false;
  const cleanupErrors: unknown[] = [];
  try {
    ticket = await reserveRenderOutput(staging, reservation, destination);
    const publicationGuard: IPublicationGuard = await preparePublicationGuard({
      root: props.root,
      parent,
      targets: [destination],
    });
    try {
      await vite.build({
        root: props.root,
        resolve: planPageResolveOptions(props.root),
        build: {
          ...planPageBuildOptions(),
          outDir: candidate,
          emptyOutDir: true,
        },
        plugins: [createPositionPagePlugin(props.root)],
      });
    } catch (error) {
      throw new Error(`automovie build failed in ${props.root}`, {
        cause: error,
      });
    }
    const produced: boolean = await fs
      .access(candidate)
      .then((): true => true)
      .catch((error: unknown): false => {
        if (readErrorCode(error) !== "ENOENT") throw error;
        return false;
      });
    if (produced) {
      await checkInterruption(props.signal);
      await verifyPublicationGuard(publicationGuard);
      const keptPrevious: boolean = await fs
        .rename(destination, previous)
        .then((): true => true)
        .catch((error: unknown): false => {
          if (readErrorCode(error) !== "ENOENT") throw error;
          return false;
        });
      try {
        await fs.rename(candidate, destination);
      } catch (cause) {
        try {
          if (keptPrevious) await fs.rename(previous, destination);
        } catch (restoreFailure) {
          keepStaging = keptPrevious;
          throw new AggregateError(
            [cause, restoreFailure],
            `Publishing build output failed and the previous build could not be restored to ${destination}` +
              (keptPrevious ? `; it remains at ${previous}` : ""),
            { cause },
          );
        }
        throw cause;
      }
    }
  } catch (error) {
    primary = error;
    hasPrimary = true;
  } finally {
    if (!keepStaging) {
      try {
        await fs.rm(staging, { recursive: true, force: true });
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
    if (cleanupErrors.length > 0)
      throw new AggregateError(
        [primary, ...cleanupErrors],
        "Production build and cleanup failed.",
        { cause: primary },
      );
    throw primary;
  }
  if (cleanupErrors.length === 1) throw cleanupErrors[0];
  if (cleanupErrors.length > 1)
    throw new AggregateError(
      cleanupErrors,
      "Production build cleanup failed.",
      { cause: cleanupErrors[0] },
    );
}

/** Read the configured Vite build output folder, defaulting to `"dist"`. */
async function resolveBuildOutDir(vite: IVite, root: string): Promise<string> {
  if (typeof vite.loadConfigFromFile !== "function") return "dist";
  const loaded = await vite.loadConfigFromFile(
    { command: "build", mode: "production" },
    undefined,
    root,
  );
  const configured: unknown = loaded?.config?.build?.outDir;
  return typeof configured === "string" && configured.trim() !== ""
    ? configured
    : "dist";
}

/** Structural Vite contract for loading the production's copy at runtime. */
interface IVite {
  build(config: object): Promise<unknown>;
  loadConfigFromFile?(
    configEnv: { command: "build"; mode: string },
    configFile?: string,
    configRoot?: string,
  ): Promise<{ config?: { build?: { outDir?: unknown } } } | null>;
}
