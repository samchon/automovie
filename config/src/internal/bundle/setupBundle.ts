import type { TestProject } from "vitest/node";

import type { IBundledTests } from "./IBundledTests";
import { loadEsbuild } from "./loadEsbuild.ts";

/**
 * Bundle the run's test files before Vitest starts a worker.
 *
 * Vitest gives a worker 60 seconds to start and loads test files meanwhile, so
 * a build there would compete with the worker for the processor and could
 * outlast that limit. An error thrown here fails the run.
 */
export default async function setupBundle(project: TestProject): Promise<void> {
  for (const plugin of project.vite.config.plugins)
    if (
      plugin.name === "automovie:bundled-tests" &&
      !project.vitest.config.watch
    ) {
      try {
        await (plugin.api as IBundledTests).bundle(
          project.vitest.state.getPaths(),
        );
      } finally {
        // Release the one-shot build graph before starting workers. A Vite
        // transform requested later starts the service again on demand.
        await loadEsbuild(project.config.root).stop();
      }
    }
}
