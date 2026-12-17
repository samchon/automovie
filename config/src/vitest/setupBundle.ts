import type { TestProject } from "vitest/node";

import type { IBundledTests } from "./IBundledTests";

/**
 * Bundle the run's test files before Vitest starts a worker.
 *
 * Vitest gives a worker 60 seconds to start and loads test files meanwhile, so
 * a build there would compete with the worker for the processor and could
 * outlast that limit. An error thrown here fails the run.
 */
export default async function setupBundle(project: TestProject): Promise<void> {
  for (const plugin of project.vite.config.plugins)
    if (plugin.name === "automovie:bundled-tests")
      await (plugin.api as IBundledTests).bundle(project.vitest.state.getPaths());
}
