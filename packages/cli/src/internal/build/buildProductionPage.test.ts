import assert from "node:assert/strict";
import * as path from "node:path";
import { describe, test } from "node:test";

import { planPageBuildOptions } from "../page/planPageBuildOptions";
import { planPageResolveOptions } from "../page/planPageResolveOptions";
import { buildProductionPage } from "./buildProductionPage";

describe("buildProductionPage", () => {
  const root: string = path.resolve("production");

  test("builds once at the production root with only the SDK's resolution and bundling options", async () => {
    const builds: object[] = [];
    assert.equal(
      await buildProductionPage({
        root,
        args: [],
        vite: {
          build: async (config: object): Promise<void> => {
            builds.push(config);
          },
        },
      }),
      0,
    );
    assert.deepEqual(builds, [
      {
        root,
        resolve: planPageResolveOptions(root),
        build: planPageBuildOptions(),
      },
    ]);
  });

  test("refuses arguments before Vite runs and keeps Vite's failure as the cause", async () => {
    let built: boolean = false;
    await assert.rejects(
      buildProductionPage({
        root,
        args: ["--outDir", "out"],
        vite: {
          build: async (): Promise<void> => {
            built = true;
          },
        },
      }),
      {
        message:
          'automovie build takes no arguments; received "--outDir" "out". Set build options in vite.config.ts.',
      },
    );
    assert.equal(built, false);

    const failure: Error = new Error("Rollup failed to resolve import");
    await assert.rejects(
      buildProductionPage({
        root,
        args: [],
        vite: {
          build: async (): Promise<never> => {
            throw failure;
          },
        },
      }),
      (error: unknown): boolean =>
        error instanceof Error &&
        error.message === `automovie build failed in ${root}` &&
        error.cause === failure,
    );
  });
});
