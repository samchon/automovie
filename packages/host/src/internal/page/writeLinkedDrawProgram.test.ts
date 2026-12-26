import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import type { ILinkedDrawProgram } from "./ILinkedDrawProgram";
import { isProductionLinked } from "./isProductionLinked";
import { writeLinkedDrawProgram } from "./writeLinkedDrawProgram";

describe("writeLinkedDrawProgram", () => {
  /** A production in a workspace whose root holds a package of any author. */
  function withProduction(
    linked: boolean,
    run: (production: string) => void,
  ): void {
    const root: string = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-linked-")),
    );
    try {
      const production: string = path.join(root, "production");
      const packages: string = path.join(root, "node_modules");
      const source: string = linked
        ? path.join(root, "dragon-body")
        : path.join(packages, ".pnpm", "dragon-body");
      const installed: string = path.join(production, "node_modules");
      for (const folder of [installed, packages, source])
        fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(
        path.join(production, "package.json"),
        '{"dependencies":{"dragon-body":"1"}}',
      );
      fs.writeFileSync(
        path.join(source, "package.json"),
        '{"name":"dragon-body","version":"1.0.0"}',
      );
      fs.symlinkSync(source, path.join(packages, "dragon-body"), "junction");
      run(production);
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  }

  const write = (production: string): ILinkedDrawProgram =>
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
      const program: ILinkedDrawProgram = write(production);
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

  test("tells a linked package of any author from an installed one", () => {
    for (const linked of [true, false])
      withProduction(linked, (production: string): void => {
        assert.equal(isProductionLinked(production), linked);
      });
  });

  test("removes the programs of ended processes and keeps those of running ones", () => {
    withProduction(true, (production: string): void => {
      const packages: string = packagesOf(production);
      const mine: ILinkedDrawProgram = write(production);
      const [ended, running]: [string, string] = ["draw-program-11-killed", "draw-program-22-working"];
      for (const name of [ended, running]) fs.mkdirSync(path.join(packages, name));
      // The system knows every process but the eleventh.
      const kill = vi.spyOn(process, "kill").mockImplementation((pid: number): true => {
        if (pid === 11) throw Object.assign(new Error("kill ESRCH"), { code: "ESRCH" });
        return true;
      });
      try {
        const next: ILinkedDrawProgram = write(production);
        assert.deepEqual(
          fs.readdirSync(packages).sort(),
          [running, mine.name, next.name].sort(),
        );
        assert.ok(kill.mock.calls.every(([, signal]): boolean => signal === 0));
      } finally {
        kill.mockRestore();
      }
    });
  });
});
