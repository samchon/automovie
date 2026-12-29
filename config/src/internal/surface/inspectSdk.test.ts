import assert from "node:assert/strict";
import * as fs from "node:fs";
import path from "node:path";
import { createFileSystem } from "typescript/fs";
import { API, type Project, type Snapshot } from "typescript/sync";
import { describe, it } from "vitest";

import { installedConsumerErrors } from "../../sdk/installedConsumerErrors.ts";
import { findWorkspaceRoot } from "../workspace/findWorkspaceRoot.ts";
import type { ISdkInventory } from "./ISdkInventory";
import type { ISdkManifest } from "./ISdkManifest";
import { crossPackageImports } from "./crossPackageImports.ts";
import { inspectSdk } from "./inspectSdk.ts";

/** Exercise TypeScript binding and module resolution without writing a workspace. */
function fixture(
  files: Record<string, string>,
  run: (project: Project, root: string) => void,
): void {
  const root: string = path.resolve("sdk-fixture").replaceAll("\\", "/");
  const config: string = root + "/tsconfig.json";
  const contents: Record<string, string> = {
    [config]: JSON.stringify({
      compilerOptions: {
        noLib: true,
        noResolve: true,
        module: "commonjs",
        types: [],
      },
      files: Object.keys(files),
    }),
  };
  for (const [file, text] of Object.entries(files))
    contents[root +
    "/" +
    file] =
    text;
  const api: API = new API({ cwd: root });
  try {
    const snapshot: Snapshot = api.createSnapshot({
      openProjects: [config],
      fileSystem: createFileSystem(Object.entries(contents)),
    });
    try {
      const project: Project | undefined = snapshot.getConfiguredProject(
        config,
      );
      assert.ok(project);
      run(project, root);
    } finally {
      snapshot.dispose();
    }
  } finally {
    api.close();
  }
}

describe("SDK boundaries", () => {
  it("Verify ownership through installed consumers and reject invalid part spans", () => {
    const root = findWorkspaceRoot(process.cwd());
    const read = (file: string): string => fs.readFileSync(path.join(root, "packages", file), "utf8");
    const skills = "cli/scaffold/instructions/.agents/skills/production/";
    const source = read("cli/scaffold/production/evidence.config.ts");
    const evidence = {
      source, installed: source, guide: read(skills + "SKILL.md"), citations: read(skills + "citations.md"),
    };
    const members = ["cli", "host", "compiler", "exchange", "render", "evidence", "archetypes", "environments"].map((folder) => {
      const manifest: ISdkManifest & { dependencies?: Record<string, string> } =
        JSON.parse(read(folder + "/package.json"));
      const installed = { name: manifest.name, ...manifest.publishConfig };
      const resolved: Record<string, string> = {};
      for (const [key, entry] of Object.entries(installed.exports)) {
        if (typeof entry === "string") continue;
        const specifier = manifest.name + key.slice(1);
        resolved[specifier] = entry.default!.slice(2);
        resolved[specifier + "#types"] = entry.types!.slice(2);
      }
      if (installed.bin?.automovie) resolved["bin"] = installed.bin.automovie;
      const expected = Object.keys(manifest.dependencies ?? {}).filter((name) => name.startsWith("@automovie/"));
      return { source: manifest, installed, resolved, expected, dependencies: [...expected] };
    });
    assert.deepEqual(installedConsumerErrors(members, evidence), []);
    const [cli, host, compiler, , render] = members;
    delete cli!.resolved["bin"];
    delete host!.resolved["@automovie/host/executable"];
    delete compiler!.resolved["@automovie/compiler#types"];
    render!.dependencies.push("@automovie/host");
    compiler!.dependencies.push("@automovie/render");
    const errors = installedConsumerErrors(members, { ...evidence, installed: "", guide: "" });
    for (const fault of ["launcher", "Host executable", "declaration @automovie/compiler",
      "Host publication", "Compiler sessions", "evidence.config.ts", "citation link"])
      assert.ok(errors.some((error) => error.includes(fault)), fault);
  });

  it("reports an excluded barrel behind a barrel that the entry reaches", () => {
    fixture({
      "src/index.ts": 'export * from "./making";',
      "src/making/index.ts": 'export * from "./parts";',
      "src/making/parts/index.ts": "export interface Part { length: number }",
    }, (project: Project, root: string): void => {
      function inspect(files: string[]): string[] {
        return inspectSdk(project, root + "/src", [], [], files).errors;
      }
      assert.deepEqual(inspect(["src"]), []);
      assert.ok(inspect(["src", "!src/making/parts/index.ts"]).includes("making/index.ts:1 cannot resolve ./parts"));
    });
  });

  it("reports an excluded dependency one hop behind the public entry", () => {
    for (const [dir, ext] of [["src", ".ts"], ["lib", ".d.ts"]] as const)
      fixture({
        [dir + "/index" + ext]: 'export type { Shape } from "./internal/shape";',
        [dir + "/internal/shape" + ext]: 'import type { Edge } from "./edge"; export interface Shape { edge: Edge }',
        [dir + "/internal/edge" + ext]: "export interface Edge { length: number }",
      }, (project: Project, root: string): void => {
        function inspect(files: string[]): string[] {
          return inspectSdk(project, root + "/" + dir, [], [], files).errors;
        }
        assert.deepEqual(inspect([dir]), []);
        assert.deepEqual(inspect([dir, "!" + dir + "/internal/edge.*"]), [
          "internal/shape" + ext + ":1 cannot resolve ./edge",
        ]);
      });
  });

  it("rejects declarations hidden by a glob on a parent directory or a filename", () => {
    fixture({
      "lib/index.d.ts": [
        'export * from "./internal/sample-set/one";',
        'export * from "./internal/other/local";',
        'export * from "./internal/other/localized";',
      ].join("\n"),
      "lib/internal/sample-set/one.d.ts": "export interface One {}",
      "lib/internal/other/local.d.ts": "export interface Local {}",
      "lib/internal/other/localized.d.ts": "export interface Kept {}",
    }, (project: Project, root: string): void => {
      const report: ISdkInventory = inspectSdk(project, root + "/lib", [], [], [
        "lib", "!lib/**/*[sS]ample*", "!lib/internal/other/local.*",
      ]);
      assert.deepEqual(report.errors.sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0), [
        "index.d.ts:1 cannot resolve ./internal/sample-set/one",
        "index.d.ts:2 cannot resolve ./internal/other/local",
        "internal/other/local.d.ts exposes Local through the SDK",
        "internal/sample-set/one.d.ts exposes One through the SDK",
      ]);
    });
  });

  it("follows type-only, renamed and namespace exports by symbol identity", () => {
    fixture({
      "src/index.ts": [
        'export * as Group from "./group";',
        'export type * from "./contract";',
        'export { original as renamed } from "./value";',
      ].join("\n"),
      "src/group/index.ts": 'export * from "./item";',
      "src/group/item.ts": [
        "export interface Item { id: number; }",
        "export namespace Item { export type T = number; }",
      ].join("\n"),
      "src/contract.ts": "export interface Contract {}",
      "src/value.ts": "const [, helper] = [0, 1]; export const original = helper;",
      "src/omitted.ts": "export interface Contract {}",
      "src/internal/helper.ts": "export const hidden = 1;",
      "src/example.test.ts": "export const test = 1;",
      "src/executable/run.ts": "export const run = 1;",
      "src/bin.ts": "export const launch = 1;",
    }, (project: Project, root: string): void => {
      const report: ISdkInventory = inspectSdk(
        project, root + "/src", ["group/index.ts", "executable/run.ts"], ["bin.ts"], [],
      );
      assert.deepEqual(report.errors, ["omitted.ts exports Contract outside the root"]);
      assert.deepEqual(report.privateDeclarations, ["value.ts:1 helper"]);
    });
  });

  it("checks a family subpath independently from a partial root barrel", () => {
    fixture({
      "src/index.ts": 'export { shown } from "./family";',
      "src/family/index.ts": "export const shown = 1, missed = 2;",
      "src/internal/impl.ts": "export const detail = 3;",
    }, (project: Project, root: string): void => {
      const report: ISdkInventory = inspectSdk(
        project, root + "/src", ["family/index.ts", "internal/impl.ts"], [], [],
      );
      assert.deepEqual(report.errors, [
        "Invalid SDK entry internal/impl.ts",
        "family/index.ts exports missed outside the root",
      ]);
    });
  });

  it("lets a published program stand for what it declares itself, and for nothing else", () => {
    fixture({
      "src/index.ts": "export const shown = 1;",
      "src/commandLine/run.ts": [
        "export function run(): void {}",
        'export { hidden } from "../internal/hidden";',
      ].join("\n"),
      "src/commandLine/other.ts": "export function other(): void {}",
      "src/photo/index.ts": "export const photo = 1;",
      "src/internal/hidden.ts": "export const hidden = 1;",
    }, (project: Project, root: string): void => {
      function inspect(entries: string[]): string[] {
        return inspectSdk(project, root + "/src", entries, [], []).errors
          .sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0);
      }
      const errors: string[] = [
        "commandLine/other.ts exports other outside the root",
        "internal/hidden.ts exports hidden outside the root",
        "photo/index.ts exports photo outside the root",
      ];
      assert.deepEqual(inspect(["commandLine/run.ts", "photo/index.ts"]), errors);
      // The same file without its entry is no program.
      assert.deepEqual(inspect(["photo/index.ts"]), [
        errors[0],
        "commandLine/run.ts exports run outside the root",
        ...errors.slice(1),
      ]);
    });
  });

  it("rejects published test, bin and executable declarations while preserving explicit entries", () => {
    fixture({
      "lib/index.d.ts": 'export * from "./demo.test";',
      "lib/demo.test.d.ts": "export declare const leak: number;",
      "lib/bin.d.ts": "export {};",
      "lib/executable/run.d.ts": "export declare function run(): void;",
      "lib/executable/local.d.ts": "export {};",
    }, (project: Project, root: string): void => {
      function inspect(files: string[]): string[] {
        return inspectSdk(
          project, root + "/lib", ["executable/run.d.ts"], ["bin.d.ts"], files,
        ).errors.sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0);
      }
      const errors: string[] = [
        "Unexpected declaration demo.test.d.ts",
        "demo.test.d.ts exposes leak through the SDK",
      ];
      assert.deepEqual(inspect(["!lib/bin.d.ts", "!lib/executable/local.d.ts"]), errors);
      assert.deepEqual(inspect(["!lib/bin.d.ts", "!lib/executable"]), [
        "Excluded declaration entry executable/run.d.ts",
        ...errors,
      ]);
      assert.deepEqual(inspect([]), [
        "Unexpected declaration bin.d.ts",
        "Unexpected declaration demo.test.d.ts",
        "Unexpected declaration executable/local.d.ts",
        errors[1],
      ]);
    });
  });

  it("checks module references across packages including tests and import types", () => {
    fixture({
      "packages/a/src/example.test.ts": [
        'import "./helper";',
        'export * from "../../b/src/private";',
        'const description = "../../b/src/file";',
      ].join("\n"),
      "packages/environments/src/opening.test.ts": [
        'import type { Part } from "@automovie/interface";',
        'export * from "@automovie/archetypes";',
        'type Car = import("@automovie/archetypes/vehicles").Car;',
      ].join("\n"),
      "packages/host/src/consumer.ts": [
        'import type { Model } from "@automovie/interface";',
        'import "./local.ts";',
        'type Local = import("../lib/local").Value;',
        'import type { Model } from "../../interface/src/Model.ts";',
        'export type { Model } from "../../interface/lib/Model";',
        'type Private = import("@automovie/interface/src/Model").Model;',
        'void import("automovie/lib/private");',
      ].join("\n"),
      "test/src/consumer.ts": [
        'import type { A } from "@automovie/a";',
        'type B = import("../../packages/b/src").B;',
        'void import("../../packages/a/src/operation");',
      ].join("\n"),
    }, (project: Project, root: string): void => {
      const errors: string[] = project.program.getSourceFileNames().flatMap(
        (file: string): string[] => crossPackageImports(root, project.program.getSourceFile(file)!),
      );
      assert.deepEqual(errors.sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0), [
        "packages/a/src/example.test.ts:2 imports ../../b/src/private",
        "packages/environments/src/opening.test.ts:2 imports @automovie/archetypes",
        "packages/environments/src/opening.test.ts:3 imports @automovie/archetypes/vehicles",
        "packages/host/src/consumer.ts:4 imports ../../interface/src/Model.ts",
        "packages/host/src/consumer.ts:5 imports ../../interface/lib/Model",
        "packages/host/src/consumer.ts:6 imports @automovie/interface/src/Model",
        "packages/host/src/consumer.ts:7 imports automovie/lib/private",
        "test/src/consumer.ts:2 imports ../../packages/b/src",
        "test/src/consumer.ts:3 imports ../../packages/a/src/operation",
      ]);
    });
  });

  it("rejects lost declaration targets even when a barrel silently exports nothing", () => {
    fixture({
      "lib/index.d.ts": [
        'export * from "./missing";',
        'export { lost } from "./owner";',
      ].join("\n"),
      "lib/owner.d.ts": "export {};",
    }, (project: Project, root: string): void => {
      const report: ISdkInventory = inspectSdk(project, root + "/lib", [], [], []);
      assert.deepEqual(report.errors.sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0), [
        "index.d.ts:1 cannot resolve ./missing",
        "index.d.ts:2 cannot resolve lost",
      ]);
    });
  });

  it("resolves cross-package declaration re-exports when paths map workspace packages to lib", () => {
    const root: string = path.resolve("sdk-paths-fixture").replaceAll("\\", "/");
    const config: string = root + "/config/tsconfig.sdk-build.json";
    const files: Record<string, string> = {
      [config]: JSON.stringify({
        compilerOptions: {
          noLib: true,
          noResolve: true,
          module: "commonjs",
          types: ["*"],
          paths: { "@automovie/*": ["../packages/*/lib/index.d.ts"] },
        },
        include: ["../packages/*/lib/**/*.d.ts"],
      }),
      [root + "/packages/interface/lib/index.d.ts"]: "export interface IAutoMovieCompilerModel {}",
      [root + "/packages/compiler/lib/index.d.ts"]: 'export type { IAutoMovieCompilerModel } from "@automovie/interface";',
    };
    const api: API = new API({ cwd: root });
    try {
      const snapshot: Snapshot = api.createSnapshot({
        openProjects: [config],
        fileSystem: createFileSystem(Object.entries(files)),
      });
      try {
        const project: Project | undefined = snapshot.getConfiguredProject(config);
        assert.ok(project);
        const report: ISdkInventory = inspectSdk(
          project,
          root + "/packages/compiler/lib",
          [],
          [],
          ["lib"],
        );
        assert.deepEqual(report.errors, []);
      } finally {
        snapshot.dispose();
      }
    } finally {
      api.close();
    }
  });

  it("checks excluded source patterns once regardless of relative import count", () => {
    const sources: Record<string, string> = {
      "src/index.ts": [
        'import { a } from "./internal/a";',
        'import { b } from "./internal/b";',
        'import { c } from "./internal/c";',
        'import { d } from "./internal/d";',
        'import { e } from "./internal/e";',
        'import { f } from "./internal/f";',
        "export const sum = a + b + c + d + e + f;",
      ].join("\n"),
      "src/internal/a.ts": "export const a = 1;",
      "src/internal/b.ts": "export const b = 2;",
      "src/internal/c.ts": "export const c = 3;",
      "src/internal/d.ts": "export const d = 4;",
      "src/internal/e.ts": "export const e = 5;",
      "src/internal/f.ts": "export const f = 6;",
    };
    fixture(sources, (project: Project, root: string): void => {
      let reads: number = 0;
      const files: string[] = [];
      Object.defineProperty(files, 0, {
        enumerable: true,
        get(): string {
          ++reads;
          return "src";
        },
      });
      files.length = 1;
      const report: ISdkInventory = inspectSdk(project, root + "/src", [], [], files);
      assert.deepEqual(report.errors, []);
      // Once for prepareSdkShipped, once for the exclusion check; never per relative import.
      assert.ok(reads <= 2, `expected <= 2 reads of files[0], got ${reads}`);
      // Control: an excluded internal target is still reported.
      const excluded: ISdkInventory = inspectSdk(
        project,
        root + "/src",
        [],
        [],
        ["src", "!src/internal/f.ts"],
      );
      assert.ok(excluded.errors.some((e: string): boolean => e.includes("cannot resolve ./internal/f")));
    });
  });
});
