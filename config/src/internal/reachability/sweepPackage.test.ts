import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { API, type Project, type Snapshot } from "typescript/sync";
import { describe, test, vi } from "vitest";

import { sweepPackage } from "./sweepPackage.ts";

function write(root: string, relative: string, content: string): void {
  const file: string = path.join(root, ...relative.split("/"));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, "utf8");
}

function withProject<T>(
  setup: (root: string) => void,
  run: (project: Project, root: string) => T,
): T {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-sweep-"));
  const log = vi.spyOn(console, "log").mockImplementation((): void => {});
  try {
    write(
      root,
      "tsconfig.json",
      JSON.stringify({
        compilerOptions: {
          target: "ES2022",
          module: "NodeNext",
          moduleResolution: "NodeNext",
          strict: true,
          noEmit: true,
        },
        include: ["packages/*/src/**/*.ts"],
      }),
    );
    setup(root);
    const configPath: string = path.join(root, "tsconfig.json");
    const api: API = new API({ cwd: root });
    try {
      const snapshot: Snapshot = api.createSnapshot({
        openProjects: [configPath],
      });
      try {
        const project: Project | undefined =
          snapshot.getConfiguredProject(configPath);
        if (project === undefined)
          throw new Error(`Could not open ${configPath}`);
        return run(project, root);
      } finally {
        snapshot.dispose();
      }
    } finally {
      api.close();
    }
  } finally {
    log.mockRestore();
    fs.rmSync(root, { recursive: true, force: true });
  }
}

describe("sweepPackage", (): void => {
  test("deletes nothing when any import is broken in dry and apply mode", (): void => {
    withProject(
      (root: string): void => {
        write(
          root,
          "packages/demo/package.json",
          JSON.stringify({
            name: "@unit/demo",
            files: ["lib"],
            publishConfig: {
              exports: {
                ".": { types: "./lib/index.d.ts", default: "./lib/index.js" },
              },
            },
          }),
        );
        write(
          root,
          "packages/demo/src/index.ts",
          'export { missing } from "./missing";\n',
        );
        write(
          root,
          "packages/demo/src/unreached/orphan.ts",
          "export const orphan: number = 1;\n",
        );
      },
      (project: Project, root: string): void => {
        const log = vi.mocked(console.log);
        log.mockClear();
        assert.equal(sweepPackage(project, root, "demo", false), 1);
        const dry = log.mock.calls.slice();
        assert.ok(dry.some(([line]) => line === "broken import: packages/demo/src/index.ts imports ./missing"));
        log.mockClear();
        assert.equal(sweepPackage(project, root, "demo", true), 1);
        assert.deepEqual(log.mock.calls, dry);
        assert.equal(
          fs.existsSync(path.join(root, "packages/demo/src/unreached/orphan.ts")),
          true,
        );
      },
    );
  });

  test("Check complete source discovery before any reachability cleanup", (): void => {
    withProject(
      (root: string): void => {
        write(
          root,
          "packages/demo/package.json",
          JSON.stringify({
            name: "@unit/demo",
            files: ["lib"],
            publishConfig: {
              exports: {
                ".": { types: "./lib/index.d.ts", default: "./lib/index.js" },
              },
            },
          }),
        );
        write(
          root,
          "packages/demo/src/index.ts",
          'import "./register"; export { used } from "./used";\n',
        );
        write(root, "packages/demo/src/register.ts", "console.log('register');");
        write(root, "packages/demo/src/executable/load.ts", 'import "../used";');
        write(root, "packages/demo/scripts/run.ts", "void 0;");
        write(
          root,
          "packages/demo/src/used.ts",
          "export const used: number = 1;\n",
        );
        write(
          root,
          "packages/demo/src/unreached/orphan.ts",
          "export const orphan: number = 2;\n",
        );
      },
      (project: Project, root: string): void => {
        const log = vi.mocked(console.log);
        log.mockClear();
        assert.equal(sweepPackage(project, root, "demo", false), 0);
        const dry = log.mock.calls.slice();
        assert.ok(fs.existsSync(path.join(root, "packages/demo/src/unreached/orphan.ts")));
        log.mockClear();
        const code: number = sweepPackage(project, root, "demo", true);
        assert.equal(code, 0);
        assert.deepEqual(log.mock.calls, [...dry, ["deleted 1 files"]]);
        for (const file of ["src/register.ts", "src/executable/load.ts", "scripts/run.ts"])
          assert.ok(fs.existsSync(path.join(root, "packages/demo", file)), file);
        assert.equal(
          fs.existsSync(path.join(root, "packages/demo/src/used.ts")),
          true,
        );
        assert.equal(
          fs.existsSync(path.join(root, "packages/demo/src/unreached/orphan.ts")),
          false,
        );
        assert.equal(
          fs.existsSync(path.join(root, "packages/demo/src/unreached")),
          false,
        );
      },
    );
  });
});
