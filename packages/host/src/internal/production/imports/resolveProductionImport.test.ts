import assert from "node:assert/strict";
import * as fs from "node:fs";
import type { ResolveHookContext, ResolveFnOutput } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { resolveProductionImport } from "./resolveProductionImport";

type Next = (
  specifier: string,
  context?: Partial<ResolveHookContext>,
) => ResolveFnOutput;

const CONTEXT: ResolveHookContext = {
  conditions: ["node", "import"],
  importAttributes: {},
  parentURL: undefined,
};

describe("resolveProductionImport", () => {
  test("keeps the default resolution when it succeeds", () => {
    withProduction((root: string, parent: string): void => {
      const next: Next = (specifier: string) => ({
        url: "file:///resolved/" + specifier,
        shortCircuit: true,
      });
      assert.deepEqual(
        resolveProductionImport(root, parent, "./util", CONTEXT, next),
        {
          url: "file:///resolved/./util",
          shortCircuit: true,
        },
      );
    });
  });

  test("retries an extensionless relative import as a TypeScript file, then as a folder index", () => {
    withProduction((root: string, parent: string): void => {
      fs.writeFileSync(path.join(root, "src", "util.ts"), "");
      fs.mkdirSync(path.join(root, "src", "lib"));
      fs.writeFileSync(path.join(root, "src", "lib", "index.ts"), "");
      const asked: string[] = [];
      const next: Next = (specifier: string) => {
        asked.push(specifier);
        if (!specifier.endsWith(".ts")) throw missing("ERR_MODULE_NOT_FOUND");
        return { url: "file:///" + specifier, shortCircuit: true };
      };
      assert.equal(
        resolveProductionImport(root, parent, "./util", CONTEXT, next).url,
        "file:///./util.ts",
      );
      assert.equal(
        resolveProductionImport(root, parent, "./lib/", CONTEXT, next).url,
        "file:///./lib/index.ts",
      );
      assert.equal(
        resolveProductionImport(root, parent, "./lib", CONTEXT, next).url,
        "file:///./lib/index.ts",
      );
      assert.deepEqual(asked, [
        "./util",
        "./util.ts",
        "./lib/",
        "./lib/index.ts",
        "./lib",
        "./lib/index.ts",
      ]);
    });
  });

  test("finds every ending in the compiler's order", () => {
    withProduction((root: string, parent: string): void => {
      const next: Next = (specifier: string) => {
        if (specifier === "./Panel") throw missing("ERR_MODULE_NOT_FOUND");
        return { url: "file:///" + specifier, shortCircuit: true };
      };
      // Written from the last ending to the first, so each one takes over.
      for (const ending of ["mjs", "mts", "jsx", "js", "tsx", "ts"]) {
        fs.writeFileSync(path.join(root, "src", `Panel.${ending}`), "");
        assert.equal(
          resolveProductionImport(root, parent, "./Panel", CONTEXT, next).url,
          `file:///./Panel.${ending}`,
        );
      }
    });
  });

  test("retries for an importing file named through a link to the production", () => {
    withProduction((root: string): void => {
      fs.writeFileSync(path.join(root, "src", "util.ts"), "");
      const alias: string = path.join(
        path.dirname(root),
        path.basename(root) + "-alias",
      );
      fs.symlinkSync(root, alias, "junction");
      try {
        const next: Next = (specifier: string) => {
          if (!specifier.endsWith(".ts")) throw missing("ERR_MODULE_NOT_FOUND");
          return { url: "file:///" + specifier, shortCircuit: true };
        };
        const parent: string = path.join(alias, "src", "film.ts");
        assert.equal(
          resolveProductionImport(root, parent, "./util", CONTEXT, next).url,
          "file:///./util.ts",
        );
      } finally {
        fs.unlinkSync(alias);
      }
    });
  });

  test("rethrows when the retry does not apply", () => {
    withProduction((root: string, parent: string): void => {
      fs.writeFileSync(path.join(root, "src", "util.ts"), "");
      const cases: readonly [string, string, string][] = [
        // code, specifier, parent
        ["ERR_INVALID_URL", "./util", parent],
        ["ERR_MODULE_NOT_FOUND", "util", parent],
        ["ERR_MODULE_NOT_FOUND", "./util.js", parent],
        ["ERR_MODULE_NOT_FOUND", "./util?raw", parent],
        ["ERR_MODULE_NOT_FOUND", "./absent", parent],
        [
          "ERR_MODULE_NOT_FOUND",
          "./util",
          path.join(path.dirname(root), "outside.ts"),
        ],
      ];
      for (const [code, specifier, from] of cases) {
        const error: Error = missing(code);
        const next: Next = (asked: string) => {
          if (asked === specifier) throw error;
          return { url: "file:///" + asked, shortCircuit: true };
        };
        assert.throws(
          () => resolveProductionImport(root, from, specifier, CONTEXT, next),
          (thrown: unknown): boolean => thrown === error,
          `${code} ${specifier}`,
        );
      }
    });
  });

  test("refuses a candidate whose real path leaves the production", () => {
    withProduction((root: string, parent: string): void => {
      const outside: string = fs.mkdtempSync(
        path.join(os.tmpdir(), "automovie-outside-"),
      );
      try {
        fs.writeFileSync(path.join(outside, "index.ts"), "");
        fs.symlinkSync(outside, path.join(root, "src", "linked"), "junction");
        const error: Error = missing("ERR_MODULE_NOT_FOUND");
        const next: Next = (specifier: string) => {
          if (specifier === "./linked") throw error;
          return { url: "file:///" + specifier, shortCircuit: true };
        };
        assert.throws(
          () =>
            resolveProductionImport(root, parent, "./linked", CONTEXT, next),
          (thrown: unknown): boolean => thrown === error,
        );
      } finally {
        fs.rmSync(outside, { recursive: true });
      }
    });
  });
});

function missing(code: string): Error {
  return Object.assign(new Error("Cannot find module"), { code });
}

function withProduction(run: (root: string, parent: string) => void): void {
  const root: string = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), "automovie-imports-")),
  );
  try {
    fs.mkdirSync(path.join(root, "src"));
    const parent: string = path.join(root, "src", "film.ts");
    fs.writeFileSync(parent, "");
    run(root, parent);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
