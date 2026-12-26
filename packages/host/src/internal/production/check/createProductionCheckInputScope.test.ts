import assert from "node:assert/strict";
import childProcess from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, describe, test, vi } from "vitest";

import { createProductionCheckInputScope } from "./createProductionCheckInputScope";

afterEach((): void => {
  vi.restoreAllMocks();
  syncBuiltinESMExports();
});

/** Answer in place of Git, which names a checkout with slashes on every system. */
function answerCheckout(checkout: string): void {
  vi.spyOn(childProcess, "execFileSync").mockImplementation(((
    program: string,
    [, folder, ...command]: readonly string[],
  ): string => {
    assert.deepEqual([program, ...command], ["git", "rev-parse", "--show-toplevel"]);
    if (path.relative(checkout, folder!).startsWith("..")) throw new Error("fatal: not a git repository");
    return checkout.replaceAll("\\", "/") + "\n";
  }) as never);
  syncBuiltinESMExports();
}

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
      answerCheckout(checkout);
      await run({ scratch, checkout, nested, standalone });
    } finally {
      await fs.rm(scratch, { recursive: true });
    }
  }

  test("finds the owning checkout of a nested production and identifies a sibling input by its bytes", async () => {
    await withCheckout(async ({ checkout, nested }) => {
      const scope = createProductionCheckInputScope(nested);
      assert.equal(await scope.project(), nested);
      assert.equal(await scope.checkout(), checkout);
      const shared: string = "../../shared/model.txt";
      const digest = (text: string): string => createHash("sha256").update(text).digest("hex");
      assert.deepEqual(await scope.hashInputs([shared]), [[path.normalize(shared), digest("3")]]);
      await fs.writeFile(path.join(checkout, "shared", "model.txt"), "1");
      assert.deepEqual(await scope.hashInputs([shared]), [[path.normalize(shared), digest("1")]]);
      await assert.rejects(
        scope.hashInputs([]),
        /Declare the scoped input files to establish result currentness\./u,
      );
      await assert.rejects(
        scope.hashInputs(["../../shared"]),
        new Error("Verification input is no file: ../../shared."),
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
          createProductionCheckInputScope(project).hashInputs([input]),
          new Error(`Verification input is outside the project and its Git checkout: ${input}.`),
        );
      await assert.rejects(
        createProductionCheckInputScope(nested).hashInputs([path.join(scratch, "outside.txt")]),
        /must be project-relative/u,
      );
      await fs.symlink(scratch, path.join(nested, "outside"), "junction");
      await assert.rejects(
        createProductionCheckInputScope(nested).hashInputs(["outside/outside.txt"]),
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
