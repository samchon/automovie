import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import type { IWorkspaceModule } from "./IWorkspaceModule";
import { workspaceModules } from "./workspaceModules.ts";

test("lists what a package and its needed packages publish, and no tool", (): void => {
  const root: string = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "workspace-modules-")),
  );
  try {
    const manifests: Readonly<Record<string, object>> = {
      site: {
        dependencies: { "@a/near": "workspace:*" },
        devDependencies: { "@a/tool": "workspace:*" },
      },
      near: {
        exports: {
          ".": { types: "./main.ts", default: "./main.ts" },
          "./part": "./part.ts",
          "./package.json": "./package.json",
        },
        dependencies: { "@a/far": "workspace:*" },
      },
      far: { main: "far.ts" },
      tool: { main: "tool.ts" },
    };
    for (const [name, manifest] of Object.entries(manifests)) {
      fs.mkdirSync(path.join(root, name));
      fs.writeFileSync(
        path.join(root, name, "package.json"),
        JSON.stringify({ name: `@a/${name}`, ...manifest }),
      );
    }
    for (
      const [from, to] of
      [["site", "near"], ["site", "tool"], ["near", "far"]] as const
    ) {
      const scope: string = path.join(root, from, "node_modules", "@a");
      fs.mkdirSync(scope, { recursive: true });
      fs.symlinkSync(path.join(root, to), path.join(scope, to), "junction");
    }
    assert.deepEqual(
      workspaceModules(path.join(root, "site")).map(
        ({ specifier, name, source }: IWorkspaceModule): string[] => [
          specifier,
          name,
          path.relative(root, source).replaceAll("\\", "/"),
        ],
      ),
      [
        ["@a/far", "@a/far", "far/far.ts"],
        ["@a/near", "@a/near", "near/main.ts"],
        ["@a/near/part", "@a/near", "near/part.ts"],
      ],
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
