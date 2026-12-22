import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { ILinkedDrawProgram } from "./ILinkedDrawProgram";
import { writeLinkedDrawProgram } from "./writeLinkedDrawProgram";

describe("writeLinkedDrawProgram", () => {
  /** A production in a workspace whose root holds the given render package. */
  function withProduction(
    linked: boolean,
    run: (production: string) => void,
  ): void {
    const root: string = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-linked-")),
    );
    try {
      const production: string = path.join(root, "production");
      const scope: string = path.join(root, "node_modules", "@automovie");
      const source: string = linked
        ? path.join(root, "render")
        : path.join(root, "node_modules", ".pnpm", "render");
      for (const folder of [production, scope, source])
        fs.mkdirSync(folder, { recursive: true });
      fs.symlinkSync(source, path.join(scope, "render"), "junction");
      run(production);
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  }

  const write = (production: string): ILinkedDrawProgram | undefined =>
    writeLinkedDrawProgram(
      production,
      path.join("src", "subjects.ts"),
      (specifier: string): string => `import ${JSON.stringify(specifier)};\n`,
    );

  const packagesOf = (production: string): string =>
    path.join(
      production, "node_modules", ".cache", "automovie", "draw", "node_modules",
    );

  test("writes a package that imports the subject module, and removes it with its cache", () => {
    withProduction(true, (production: string): void => {
      const program: ILinkedDrawProgram | undefined = write(production);
      assert.ok(program !== undefined);
      const folder: string = path.join(packagesOf(production), program.name);
      const manifest: { name: string; main: string } = JSON.parse(
        fs.readFileSync(path.join(folder, "package.json"), "utf8"),
      );
      assert.equal(manifest.name, program.name);
      const imported: string = /^import "(.+)";\n$/u.exec(
        fs.readFileSync(path.join(folder, manifest.main), "utf8"),
      )![1]!;
      assert.equal(
        path.resolve(folder, imported),
        path.join(production, "src", "subjects.ts"),
      );
      assert.equal(path.dirname(program.cacheDir), folder);
      fs.mkdirSync(program.cacheDir);
      program.remove();
      assert.deepEqual(fs.readdirSync(packagesOf(production)), []);
    });
  });

  test("writes nothing when the SDK is installed", () => {
    withProduction(false, (production: string): void => {
      assert.equal(write(production), undefined);
      assert.deepEqual(fs.readdirSync(production), []);
    });
  });

  test("removes the programs of ended processes and keeps those of running ones", () => {
    withProduction(true, (production: string): void => {
      const ended: number = spawnSync(process.execPath, ["--version"]).pid;
      const packages: string = packagesOf(production);
      const running: ILinkedDrawProgram = write(production)!;
      fs.mkdirSync(path.join(packages, `draw-program-${ended}-killed`));
      const next: ILinkedDrawProgram = write(production)!;
      assert.deepEqual(
        fs.readdirSync(packages).sort(),
        [running.name, next.name].sort(),
      );
    });
  });
});
