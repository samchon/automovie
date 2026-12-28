import assert from "node:assert/strict";
import * as path from "node:path";
import { test } from "vitest";

import type { IWorkspacePackage } from "./IWorkspacePackage";
import { prepareBrowserResolver } from "./prepareBrowserResolver.ts";

test("an ES module reaches a CommonJS dependency and its own require target", (): void => {
  const first: string = path.resolve("client");
  const second: string = path.resolve("provider");
  const packages: IWorkspacePackage[] = [
    {
      folder: first,
      installed: [],
      manifest: {
        name: "@example/view",
        main: "./src/index.ts",
        publishConfig: {
          exports: {
            ".": { types: "./lib/index.d.ts", default: "./lib/index.mjs" },
            "./math": { import: "./lib/math.mjs", require: "./lib/math.cjs" },
          },
        },
      },
    },
    {
      folder: second,
      installed: [],
      manifest: {
        name: "@example/model",
        exports: { ".": "./src/index.ts" },
        publishConfig: {
          exports: {
            ".": { types: "./lib/index.d.ts", default: "./lib/index.js" },
          },
        },
      },
    },
  ];
  const resolve = prepareBrowserResolver(packages);
  assert.equal(
    resolve("@example/view", "import"),
    path.join(first, "lib/index.mjs"),
  );
  assert.equal(
    resolve("@example/model", "import"),
    path.join(second, "lib/index.js"),
  );
  assert.equal(
    resolve("@example/view/math", "require"),
    path.join(first, "lib/math.cjs"),
  );
  assert.equal(
    resolve("@example/view/math", "import"),
    path.join(first, "lib/math.mjs"),
  );
});

test("browser resolution follows condition order and never falls through to source", (): void => {
  const folder: string = path.resolve("sdk");
  const resolve = prepareBrowserResolver([{
    folder,
    installed: [],
    manifest: {
      name: "sdk",
      exports: { "./private": "./src/private.ts" },
      publishConfig: {
        exports: {
          ".": { node: "./lib/node.js", browser: "./lib/web.js", default: "./lib/main.js" },
          "./first": { default: "./lib/common.js", import: "./lib/late.mjs" },
          "./esm": { module: "./lib/shared.mjs", require: "./lib/server.js" },
          "./only": { types: "./lib/only.d.ts", require: "./lib/only.cjs" },
          "./source": "./src/index.ts",
          "./escape": "./lib/../src/fallback.js",
        },
      },
    },
  }]);
  assert.equal(resolve("sdk", "import"), path.join(folder, "lib/web.js"));
  assert.equal(resolve("sdk/first", "import"), path.join(folder, "lib/common.js"));
  assert.equal(resolve("sdk/esm", "require"), path.join(folder, "lib/shared.mjs"));
  assert.throws(() => resolve("sdk/private", "import"), /No published export/u);
  for (const name of ["sdk/only", "sdk/source", "sdk/escape"])
    assert.throws(() => resolve(name, "import"), /No published browser module/u);
});
