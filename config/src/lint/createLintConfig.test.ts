import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as ts from "typescript/ast";
import { API } from "typescript/sync";
import { onTestFinished, test, vi } from "vitest";

import { buildLintConfig } from "../internal/lint/buildLintConfig.ts";
import { crossPackageImports } from "../internal/surface/crossPackageImports.ts";
import type { IWorkspaceMember } from "../internal/workspace/IWorkspaceMember";
import { declarationPeer } from "../internal/workspace/declarationPeer.ts";
import { createLintConfig } from "./createLintConfig.ts";

const CONFIG: string = path.join(__dirname, "../..");

test("keeps place and thing packages independent", () => {
  const root = path.dirname(CONFIG);
  const api = new API({ cwd: root });
  try {
    for (const member of ["archetypes", "environments"]) {
      const folder = path.join(root, "packages", member);
      const other = member === "archetypes" ? "environments" : "archetypes";
      const name = "@automovie/" + other;
      const restricted = restrictions(createLintConfig(folder));
      assert.ok(restricted(name) && restricted(name + "/helpers"));
      assert.ok(!restricted("@automovie/interface") && !restricted(name + "-example"));
      const file = `packages/${member}/src/example.test.ts`;
      const statements = [
        `import { make } from "${name}";`,
        `type Item = import("${name}").Item;`,
        `export * from "${name}";`,
        `import "../../${other}/src";`,
        `import "../../${other}/src/internal/test/helper";`,
        'import type { Item } from "@automovie/interface";',
        'import "./helper";',
      ];
      const parsed = api.createSourceFile(path.join(root, file), statements.join("\n"));
      try {
        assert.deepEqual(crossPackageImports(root, parsed.sourceFile).sort(), [
          `${file}:1 imports ${name}`,
          `${file}:2 imports ${name}`,
          `${file}:3 imports ${name}`,
          `${file}:4 imports ../../${other}/src`,
          `${file}:5 imports ../../${other}/src/internal/test/helper`,
        ]);
      } finally {
        parsed.dispose();
      }
      const manifest = JSON.parse(fs.readFileSync(path.join(folder, "package.json"), "utf8"));
      function dependencies(fields: Record<string, Record<string, string>>): string[] {
        const peer = "@automovie/" + declarationPeer(member);
        return ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"]
          .filter((field) => Object.entries(fields[field] ?? {}).some(([key, value]) =>
            key === peer || value.startsWith("npm:" + peer + "@")));
      }
      assert.deepEqual(dependencies(manifest), []);
      assert.deepEqual(Object.keys(manifest.dependencies), ["@automovie/interface"]);
      assert.deepEqual(dependencies({ devDependencies: { [name]: "workspace:^" } }), ["devDependencies"]);
    }
  } finally {
    api.close();
  }
});

test("import restrictions distinguish private paths from public or similarly named modules", (): void => {
  const restricted: (specifier: string) => boolean = restrictions(createLintConfig(CONFIG));
  for (const specifier of [
    "../packages/exchange",
    "../../packages/recovery/scripts/preparePhotoAssets",
    "../../../packages/human/src/internal/test/fixture",
    "../../packages/geometry/src",
    "../../packages/geometry/lib/index",
    "../../website/scripts",
    "../test/fixtures",
    "../../../test/src/internal/skin/farthestOnGpu",
    "../../website/src",
    "../geometry/lib/index",
    "../../geometry/src/index",
    "@automovie/geometry/src",
    "automovie/lib/internal",
  ])
    assert.ok(restricted(specifier), specifier);
  for (const specifier of [
    "../testing/helpers",
    "../../config/ConfigAddress",
    "../geometry/library",
    "./src/local",
    "../src/internal/photo-training/trainFaceFit",
    "../../src/internal/photo-runtime/face-fit/FACE_FIT_PIN",
    "../../../src/internal/foo",
    "@automovie/website",
    "@automovie/website/checks",
    "@automovie/website/compute",
    "@automovie/host/executable",
    "@automovie/geometry",
    "automovie",
    "automovie/src-map",
    "another-package/lib",
  ])
    assert.ok(!restricted(specifier), specifier);
});

test("package boundaries admit exactly the source and declaration roots of Interface", (): void => {
  const root: string = path.dirname(CONFIG);
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, "packages/interface/package.json"), "utf8"),
  );
  for (const config of [
    createLintConfig(path.join(root, "test"), { documented: true }),
    createLintConfig(path.join(root, "packages/host")),
  ]) {
    const [severity, { elements }] = config.rules!["boundaries/entry-point"] as
      [string, { elements: IElement[] }];
    assert.equal(severity, "error");
    const packages = elements.find((element) => element.pattern === "packages/*/**");
    assert.deepEqual(packages?.entry, [manifest.main, manifest.publishConfig.types]);
    const restricted = restrictions(config);
    assert.ok(!restricted(manifest.name));
    assert.ok(restricted(`${manifest.name}/src/index`));
    assert.ok(restricted(`${manifest.name}/lib/index`));
  }
});

test("a published package reaches no private member by name or by path, and a private one may", (): void => {
  const members: IWorkspaceMember[] = [
    { name: "@unit/shape", folder: "packages/shape", pattern: "packages/*", private: false },
    { name: "@unit/bench", folder: "bench", pattern: "bench", private: true },
    { name: "site", folder: "site", pattern: "site", private: true },
  ];
  const shipped: (specifier: string) => boolean = restrictions(buildLintConfig(undefined, members, "packages/shape"));
  const own: (specifier: string) => boolean = restrictions(buildLintConfig(undefined, members, "site"));
  for (const name of ["@unit/bench", "@unit/bench/checks", "site"]) {
    assert.ok(shipped(name), name);
    assert.ok(!own(name), name);
  }
  assert.ok(!shipped("@unit/bench-press"));
  for (const file of ["../../../bench/src/index", "../../../site/scripts/run"]) {
    assert.ok(shipped(file), file);
    assert.ok(own(file), file);
  }
  const [, { elements, rules }]: [string, IElementTypes] =
    buildLintConfig(undefined, members, "packages/shape").rules!["boundaries/element-types"] as unknown as [string, IElementTypes];
  assert.deepEqual(rules, [{ from: "package", disallow: ["private", "test"] }]);
  assert.deepEqual(
    elements.filter(({ type }: IElement): boolean => type === "private").map((
      { pattern }: IElement,
    ): string => pattern),
    ["bench/**", "site/**"],
  );
});

test("a member's folder decides its rules in whatever folder the lint tool works", async (): Promise<void> => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "lint-"));
  onTestFinished((): void => fs.rmSync(root, { recursive: true, force: true }));
  const elsewhere: string = path.join(root, "elsewhere");
  const workspace: string = path.join(root, "workspace");
  const shape: string = path.join(workspace, "packages", "shape");
  const bench: string = path.join(workspace, "bench");
  for (const folder of [elsewhere, shape, bench])
    fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(
    path.join(workspace, "pnpm-workspace.yaml"),
    "packages:\n  - bench\n  - packages/*\n",
  );
  fs.writeFileSync(
    path.join(shape, "package.json"),
    JSON.stringify({ name: "@unit/shape" }),
  );
  fs.writeFileSync(
    path.join(bench, "package.json"),
    JSON.stringify({ name: "@unit/bench", private: true }),
  );

  vi.spyOn(process, "cwd").mockReturnValue(elsewhere);
  onTestFinished((): void => void vi.restoreAllMocks());
  assert.ok(restrictions(createLintConfig(shape))("@unit/bench"));
  assert.ok(!restrictions(createLintConfig(bench))("@unit/bench"));
  assert.throws(
    (): unknown => createLintConfig(path.join(shape, "src")),
    /is no member of the workspace/u,
  );
  assert.throws(
    (): unknown => createLintConfig(elsewhere),
    /No pnpm-workspace\.yaml lies at or above/u,
  );
  const own: ReturnType<typeof createLintConfig> = (await import("../../lint.config.ts")).default;
  assert.ok(restrictions(own)("../../website/scripts"));
});

test("omits empty alternation patterns when a workspace has no private members or no members", (): void => {
  const onlyPublished: (specifier: string) => boolean = restrictions(
    buildLintConfig(
      undefined,
      [
        {
          name: "@unit/shape",
          folder: "packages/shape",
          pattern: "packages/*",
          private: false,
        },
      ],
      "packages/shape",
    ),
  );
  assert.ok(!onlyPublished(""));
  assert.ok(!onlyPublished("/abs"));
  assert.ok(!onlyPublished("../local/helper"));
  assert.ok(onlyPublished("../packages/other"));

  const empty: (specifier: string) => boolean = restrictions(
    buildLintConfig(undefined, [], "packages/shape"),
  );
  assert.ok(!empty(""));
  assert.ok(!empty("/abs"));
  assert.ok(!empty("../local/helper"));
});

test("named import aliases are errors with or without deterministicPow", (): void => {
  const base = createLintConfig(CONFIG).rules!["no-restricted-syntax"];
  const arithmetic = createLintConfig(CONFIG, { deterministicPow: true }).rules!["no-restricted-syntax"];
  assert.deepEqual(base, [
    "error",
    {
      selector: "ImportSpecifier:has(> :not(.id))",
      message: "Use the original name of the named import without an alias.",
    },
  ]);
  assert.ok(Array.isArray(arithmetic));
  assert.deepEqual(arithmetic.slice(0, 2), base);
});

test("deterministicPow restricts **= as an AssignmentExpression", (): void => {
  const rules: NonNullable<ReturnType<typeof createLintConfig>["rules"]> =
    createLintConfig(CONFIG, { deterministicPow: true }).rules!;
  const setting: unknown = rules["no-restricted-syntax"];
  const [, ...entries]: [string, ...ISyntaxRestriction[]] = setting as [string, ...ISyntaxRestriction[]];
  const selectors: string[] = entries.map((entry: ISyntaxRestriction): string => entry.selector);
  assert.ok(selectors.includes('AssignmentExpression[operator="**="]'));
  assert.ok(!selectors.includes('BinaryExpression[operator="**="]'));
  assert.equal((setting as unknown[])[0], "error");

  // The lint host reads the operator of a TypeScript binary node for an
  // AssignmentExpression selector. Exercise the configured operator on parsed inputs.
  const api = new API({ cwd: CONFIG });
  try {
    const parsed = api.createSourceFile("operators.ts", "a **= b; a *= b; a ** 2; obj.x **= 2;");
    try {
      const source = parsed.sourceFile;
      const hits: string[] = [];
      for (const node of source.statements) {
        assert.ok(ts.isExpressionStatement(node) && ts.isBinaryExpression(node.expression));
        const { operatorToken } = node.expression;
        if (!ts.isAssignmentOperator(operatorToken.kind)) continue;
        const op = operatorToken.getText(source);
        for (const entry of entries)
          if (entry.selector === `AssignmentExpression[operator="${op}"]`) {
            assert.match(entry.message, /AutoMovieGeometryMath\.pow/u);
            hits.push(node.expression.getText(source));
          }
      }
      assert.deepEqual(hits, ["a **= b", "obj.x **= 2"]);
    } finally {
      parsed.dispose();
    }
  } finally {
    api.close();
  }
});

test("deterministicPow restricts numeric ** including squaring while allowing bigint literals", (): void => {
  const rules: NonNullable<ReturnType<typeof createLintConfig>["rules"]> =
    createLintConfig(CONFIG, { deterministicPow: true }).rules!;
  const [, ...entries]: [string, ...ISyntaxRestriction[]] =
    rules["no-restricted-syntax"] as [string, ...ISyntaxRestriction[]];
  const binary: ISyntaxRestriction | undefined = entries.find(
    (entry: ISyntaxRestriction): boolean =>
      entry.selector.startsWith('BinaryExpression[operator="**"]'),
  );
  assert.ok(binary !== undefined);
  assert.equal(
    binary.selector,
    'BinaryExpression[operator="**"]:not([right.type="BigIntLiteral"]):not([left.type="BigIntLiteral"])',
  );
  assert.match(binary.message, /AutoMovieGeometryMath\.pow/u);
});

/** Whether the config's import patterns refuse a specifier. */
function restrictions(
  config: ReturnType<typeof createLintConfig>,
): (
  specifier: string,
) => boolean {
  const setting: unknown = config.rules!["no-restricted-imports"];
  const [, options]: [string, IImportRestrictions] = setting as [string, IImportRestrictions];
  const patterns: RegExp[] = options.patterns.map(
    (item: IImportPattern): RegExp => new RegExp(item.regex, "iu"),
  );
  return (specifier: string): boolean => patterns.some(
    (pattern: RegExp): boolean => pattern.test(specifier),
  );
}

interface IElementTypes {
  elements: IElement[];
  rules: { from: string; disallow: string[] }[];
}

interface IElement {
  type: string;
  pattern: string;
  entry?: string | readonly string[];
}

interface IImportRestrictions {
  patterns: IImportPattern[];
}

interface IImportPattern {
  regex: string;
}

interface ISyntaxRestriction {
  selector: string;
  message: string;
}
