import type { IAutoMovieProductionCheckMeasurement } from "@automovie/interface";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { createProductionCheckInputScope } from "./createProductionCheckInputScope";

describe("createProductionCheckInputScope", () => {
  /**
   * A scratch folder holding `outside.txt`, a standalone folder and a Git
   * checkout whose production lives at `movies/episode` beside
   * `shared/model.txt`.
   */
  async function withCheckout(
    run: (folders: { scratch: string; checkout: string; nested: string; standalone: string }) => Promise<void>,
  ): Promise<void> {
    const scratch: string = await fs.realpath(
      await fs.mkdtemp(path.join(os.tmpdir(), "automovie-check-scope-")),
    );
    try {
      const checkout: string = path.join(scratch, "checkout");
      const nested: string = path.join(checkout, "movies", "episode");
      const standalone: string = path.join(scratch, "standalone");
      await fs.mkdir(nested, { recursive: true });
      await fs.mkdir(path.join(checkout, "shared"));
      await fs.mkdir(standalone);
      await fs.writeFile(path.join(checkout, "shared", "model.txt"), "3");
      await fs.writeFile(path.join(scratch, "outside.txt"), "3");
      execFileSync("git", ["-C", checkout, "init", "--quiet", "--template="], { windowsHide: true });
      await run({ scratch, checkout, nested, standalone });
    } finally {
      await fs.rm(scratch, { recursive: true });
    }
  }

  function measurement(input: string): IAutoMovieProductionCheckMeasurement {
    return {
      id: "shared-model",
      kind: "measure",
      title: "The model clears its support",
      scope: "shared model clearance",
      inputs: [input],
      unit: "m",
      minimum: 2,
      measure: (): number => 3,
    };
  }

  test("finds the owning checkout of a nested production and identifies a sibling input by its bytes", async () => {
    await withCheckout(async ({ checkout, nested }) => {
      const scope = createProductionCheckInputScope(nested);
      assert.equal(await scope.project(), nested);
      assert.equal(await scope.checkout(), checkout);
      const check: IAutoMovieProductionCheckMeasurement = measurement("../../shared/model.txt");
      const before: string = await scope.identify(check);
      assert.equal(await scope.identify({ ...check, enabled: false }), before);
      await fs.writeFile(path.join(checkout, "shared", "model.txt"), "1");
      assert.notEqual(await scope.identify(check), before);
      await assert.rejects(
        scope.identify({ ...check, inputs: [] }),
        /Declare the scoped input files to establish result currentness\./u,
      );
    });
  });

  test("refuses an input outside the production and its checkout, by name or through a junction", async () => {
    await withCheckout(async ({ scratch, nested, standalone }) => {
      assert.equal(await createProductionCheckInputScope(standalone).checkout(), null);
      for (const [project, input] of [
        [nested, "../../../outside.txt"],
        [standalone, "../outside.txt"],
      ] as const)
        await assert.rejects(
          createProductionCheckInputScope(project).identify(measurement(input)),
          new Error(`Verification input is outside the project and its Git checkout: ${input}.`),
        );
      await assert.rejects(
        createProductionCheckInputScope(nested).identify(measurement(path.join(scratch, "outside.txt"))),
        /must be project-relative/u,
      );
      await fs.symlink(scratch, path.join(nested, "outside"), "junction");
      await assert.rejects(
        createProductionCheckInputScope(nested).identify(measurement("outside/outside.txt")),
        new Error(
          "Verification input resolves outside the project and its Git checkout: outside/outside.txt.",
        ),
      );
    });
  });

  test("refuses loaded sources whose bytes changed afterwards", async () => {
    await withCheckout(async ({ checkout }) => {
      const scope = createProductionCheckInputScope(checkout);
      await assert.rejects(
        scope.verifySources(new Map([["shared/model.txt", "0".repeat(64)]])),
        new Error(
          `Verification source changed after it loaded: ${path.join("shared", "model.txt")}. Run check again.`,
        ),
      );
    });
  });
});
