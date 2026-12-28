import assert from "node:assert/strict";
import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test, vi } from "vitest";

import type { IProductionPackage } from "./IProductionPackage";
import { createPackageLocator } from "./createPackageLocator";
import { listProductionPackages } from "./listProductionPackages";

describe("createPackageLocator", (): void => {
  const NAMES: readonly string[] = ["body", "motion", "scales", "wings"];

  /** Run in a production whose packages each depend on all the others. */
  function withProduction(run: (root: string) => void): void {
    const root: string = fs.realpathSync(
      fs.mkdtempSync(path.join(os.tmpdir(), "automovie-locator-")),
    );
    try {
      install(root, "film", "1.0.0", NAMES);
      for (const name of NAMES)
        install(path.join(root, "node_modules", name), name, "1.0.0", NAMES);
      run(root);
    } finally {
      fs.rmSync(root, { recursive: true });
    }
  }

  function install(
    folder: string,
    name: string,
    version: string,
    dependencies: readonly string[],
  ): void {
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(
      path.join(folder, "package.json"),
      JSON.stringify({
        name,
        version,
        dependencies: Object.fromEntries(
          dependencies.map((one: string): [string, string] => [one, "1"]),
        ),
      }),
    );
  }

  /** The versions that a production lists, by their names, and every path that was looked for. */
  function list(root: string): {
    readonly versions: readonly string[];
    readonly looked: readonly string[];
  } {
    const look = vi.spyOn(fs, "existsSync");
    syncBuiltinESMExports();
    try {
      const versions: readonly string[] = listProductionPackages(
        root,
        "production",
      ).map(
        ({ manifest }: IProductionPackage): string =>
          `${manifest.name} ${manifest.version}`,
      );
      return {
        versions,
        looked: look.mock.calls
          .map(([file]): string => path.relative(root, String(file)))
          .filter((file: string): boolean => file.startsWith("node_modules")),
      };
    } finally {
      look.mockRestore();
      syncBuiltinESMExports();
    }
  }

  test("looks at no folder twice, however many packages ask for it", (): void => {
    withProduction((root: string): void => {
      const { versions, looked } = list(root);
      assert.deepEqual(versions, NAMES.map((name: string): string => `${name} 1.0.0`));
      assert.ok(looked.length >= NAMES.length);
      assert.deepEqual(looked, [...new Set(looked)]);
    });
  });

  test("still finds the other version that one package keeps for itself", (): void => {
    withProduction((root: string): void => {
      const own: string = path.join(root, "node_modules", "motion", "node_modules", "wings");
      install(own, "wings", "2.0.0", []);
      assert.deepEqual([...list(root).versions].sort(), [
        "body 1.0.0", "motion 1.0.0", "scales 1.0.0", "wings 1.0.0", "wings 2.0.0",
      ]);
      const locate = createPackageLocator("production");
      assert.equal(locate(path.join(root, "node_modules", "motion"))("wings"), own);
      assert.equal(locate(root)("wings"), path.join(root, "node_modules", "wings"));
      assert.equal(locate(root)("absent"), null);
      // A tree that is read again shows what was installed since.
      install(path.join(root, "node_modules", "absent"), "absent", "1.0.0", []);
      assert.notEqual(createPackageLocator("production")(root)("absent"), null);
    });
  });
});
