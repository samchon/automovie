import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import { listProductionPackages } from "../production/imports/listProductionPackages";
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

  test("takes a kept bundle until a file that it was made from changes, comes or goes", () => {
    withProduction(true, (production: string): void => {
      const module: string = path.join(production, "src", "subjects.ts");
      const source: string = path.join(production, "..", "dragon-body", "index.ts");
      const settings: string = path.join(production, "..", "dragon-body", "tsconfig.json");
      fs.mkdirSync(path.dirname(module));
      for (const file of [module, source]) fs.writeFileSync(file, "export {};\n");
      /** Bundle again only where no earlier bundle was taken, as Vite does, five seconds after the last edit. */
      const run = (): string => {
        const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5000);
        try {
          const program: ILinkedDrawProgram = write(production);
          if (!fs.existsSync(program.cacheDir)) {
            fs.mkdirSync(program.cacheDir);
            program.keep([module, source, path.join(packagesOf(production), program.name, "index.js")]);
          }
          program.remove();
          return program.name;
        } finally {
          clock.mockRestore();
        }
      };
      const first: string = run();
      assert.equal(run(), first);
      const changes: readonly (() => void)[] = [
        (): void => fs.writeFileSync(source, "export default 1;\n"),
        (): void => fs.writeFileSync(settings, "{}"),
        (): void => fs.rmSync(settings),
      ];
      let last: string = first;
      for (const change of changes) {
        change();
        const next: string = run();
        assert.notEqual(next, last);
        assert.equal(run(), next);
        last = next;
      }
    });
  });

  test("gives up a bundle whose files changed while it was made", () => {
    withProduction(true, (production: string): void => {
      const module: string = path.join(production, "src", "subjects.ts");
      fs.mkdirSync(path.dirname(module));
      const program: ILinkedDrawProgram = write(production);
      fs.writeFileSync(module, "export {};\n");
      program.keep([module]);
      program.remove();
      assert.deepEqual(fs.readdirSync(packagesOf(production)), []);
    });
  });

  test("tells a linked package of any author from an installed one", () => {
    for (const linked of [true, false])
      withProduction(linked, (production: string): void => {
        assert.equal(isProductionLinked(listProductionPackages(production)), linked);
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

  test("preserves foreign folders and recovers from changed inputs and damaged outputs", () => {
    withProduction(true, (production: string): void => {
      const packages: string = packagesOf(production);
      fs.mkdirSync(packages, { recursive: true });
      const foreign: string = path.join(packages, "foreign");
      fs.mkdirSync(foreign);
      fs.writeFileSync(path.join(foreign, "notes.txt"), "mine");
      const module: string = path.join(production, "src", "subjects.ts");
      fs.mkdirSync(path.dirname(module), { recursive: true });
      fs.writeFileSync(module, "export {a};\n");
      const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5000);
      try {
        const first: ILinkedDrawProgram = write(production);
        fs.mkdirSync(first.cacheDir, { recursive: true });
        fs.writeFileSync(path.join(first.cacheDir, "deps.js"), "ok");
        first.keep([module]);
        first.remove();
        assert.equal(fs.existsSync(path.join(foreign, "notes.txt")), true);

        const again: ILinkedDrawProgram = write(production);
        assert.equal(again.name, first.name);
        again.remove();

        const { mtime } = fs.statSync(module);
        fs.writeFileSync(module, "export {b};\n");
        fs.utimesSync(module, mtime, mtime);
        const edited: ILinkedDrawProgram = write(production);
        assert.notEqual(edited.name, first.name);
        edited.remove();

        const cached: ILinkedDrawProgram = write(production);
        fs.mkdirSync(cached.cacheDir, { recursive: true });
        const output: string = path.join(cached.cacheDir, "deps.js");
        fs.writeFileSync(output, "ok");
        cached.keep([module]);
        cached.remove();
        const taken: ILinkedDrawProgram = write(production);
        assert.equal(taken.name, cached.name);
        taken.remove();
        fs.writeFileSync(output, "no");
        const recovered: ILinkedDrawProgram = write(production);
        assert.notEqual(recovered.name, cached.name);
        recovered.remove();
      } finally {
        clock.mockRestore();
      }
    });
  });

  test("skips bundle input stats for live other-module and duplicate bundles", () => {
    withProduction(true, (production: string): void => {
      const packages: string = packagesOf(production);
      const moduleA: string = path.join(production, "src", "subjects.ts");
      const moduleB: string = path.join(production, "src", "other.ts");
      fs.mkdirSync(path.dirname(moduleA));
      fs.writeFileSync(moduleA, "export const a = 1;\n");
      fs.writeFileSync(moduleB, "export const b = 2;\n");
      const trackedB: string[] = Array.from({ length: 6 }, (_: unknown, i: number): string => {
        const file: string = path.join(production, "src", `dep-${i}.ts`);
        fs.writeFileSync(file, `export const d = ${i};\n`);
        return file;
      });
      const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 5000);
      const kill = vi.spyOn(process, "kill").mockImplementation((pid: number): true => {
        if (pid === 99) throw Object.assign(new Error("kill ESRCH"), { code: "ESRCH" });
        return true;
      });
      try {
        // Keep one live bundle for moduleB and two bundles for moduleA.
        const progB: ILinkedDrawProgram = writeLinkedDrawProgram(
          production,
          path.join("src", "other.ts"),
          (specifier: string): string => `import ${JSON.stringify(specifier)};\n`,
        );
        progB.keep([moduleB, ...trackedB]);
        const progA1: ILinkedDrawProgram = write(production);
        progA1.keep([moduleA]);
        // Duplicate live bundle for moduleA (different folder name, same text).
        const dupName: string = "draw-program-77-dup";
        fs.cpSync(path.join(packages, progA1.name), path.join(packages, dupName), { recursive: true });
        // Mark moduleB's bundle as live (current process PID already in its name).
        const stat = vi.spyOn(fs, "statSync");
        syncBuiltinESMExports();
        try {
          const taken: ILinkedDrawProgram = write(production);
          assert.equal(taken.name, progA1.name);
          const statsOnB: number = stat.mock.calls.filter(([target]): boolean =>
            trackedB.includes(String(target)),
          ).length;
          assert.equal(statsOnB, 0);
          taken.remove();
        } finally {
          stat.mockRestore();
          syncBuiltinESMExports();
        }
        // Control: an unused stale bundle of moduleB is still inspected and removed.
        const staleB: string = path.join(packages, "draw-program-99-stale");
        fs.cpSync(path.join(packages, progB.name), staleB, { recursive: true });
        fs.writeFileSync(trackedB[0]!, "export const d = 999;\n");
        const after: ILinkedDrawProgram = write(production);
        after.remove();
        assert.equal(fs.existsSync(staleB), false);
      } finally {
        kill.mockRestore();
        clock.mockRestore();
      }
    });
  });
});
