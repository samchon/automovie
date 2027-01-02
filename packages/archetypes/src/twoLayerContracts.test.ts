import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as ts from "typescript/ast";
import { API } from "typescript/sync";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "./primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHorse } from "./templates/animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeDoor } from "./templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeHandwear } from "./templates/garments/AutoMovieArchetypeHandwear";
import { AutoMovieArchetypeDrinkware } from "./templates/props/AutoMovieArchetypeDrinkware";
import { AutoMovieArchetypeCar } from "./templates/vehicles/AutoMovieArchetypeCar";

const PACKAGE_ROOT = path.resolve(__dirname, "..");
const SRC_ROOT = path.resolve(__dirname);

function readText(file: string): string {
  return fs.readFileSync(file, "utf8");
}

function collectSourceFiles(root: string): string[] {
  const found: string[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) found.push(...collectSourceFiles(target));
    else if (
      entry.isFile() &&
      entry.name.endsWith(".ts") &&
      !entry.name.endsWith(".test.ts") &&
      entry.name !== "index.ts"
    ) {
      found.push(target);
    }
  }
  return found.sort();
}

function collectBarrelDirectories(root: string): string[] {
  const dirs: string[] = [root];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    dirs.push(...collectBarrelDirectories(path.join(root, entry.name)));
  }
  return dirs.sort();
}

function exportedIdentitiesOf(file: string): string[] {
  const source = readText(file);
  const found: string[] = [];
  for (const match of source.matchAll(
    /^export\s+(?:declare\s+)?(?:namespace|type|interface|function|class|const|enum)\s+([A-Za-z0-9_]+)/gm,
  )) {
    found.push(match[1]!);
  }
  return found;
}

test("root barrel exposes only primitives and templates", () => {
  const lines = readText(path.join(SRC_ROOT, "index.ts"))
    .trim()
    .split(/\r?\n/u);
  assert.deepEqual(lines, [
    'export * from "./primitives";',
    'export * from "./templates";',
  ]);
});

test("all primitive and template barrels match their directory entries exactly", () => {
  const dirs = [
    ...collectBarrelDirectories(path.join(SRC_ROOT, "primitives")),
    ...collectBarrelDirectories(path.join(SRC_ROOT, "templates")),
  ];
  const mismatches: string[] = [];
  for (const dir of dirs) {
    const indexPath = path.join(dir, "index.ts");
    const rel = path.relative(SRC_ROOT, dir).replaceAll("\\", "/");
    if (!fs.existsSync(indexPath)) {
      mismatches.push(`${rel}: missing index.ts`);
      continue;
    }
    const exports = Array.from(
      readText(indexPath).matchAll(/^export\s+\*\s+from\s+["']\.\/([^"']+)["'];?\s*$/gmu),
      (match) => match[1]!,
    );
    const entries = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((entry) => {
        if (entry.isDirectory()) return true;
        return entry.isFile() && entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") && entry.name !== "index.ts";
      })
      .map((entry) => (entry.isDirectory() ? entry.name : entry.name.slice(0, -3)));
    const exportSet = new Set(exports);
    const entrySet = new Set(entries);
    const missing = entries.filter((name) => !exportSet.has(name)).sort();
    const extra = exports.filter((name) => !entrySet.has(name)).sort();
    if (missing.length > 0 || extra.length > 0 || exports.length !== exportSet.size) {
      mismatches.push(
        `${rel}: missing=[${missing.join(", ")}] extra=[${extra.join(", ")}] duplicateCount=${exports.length - exportSet.size}`,
      );
    }
  }
  assert.deepEqual(mismatches, []);
});

test("public primitive and template modules keep strict imports, no legacy create, and unique names", () => {
  const files = [
    ...collectSourceFiles(path.join(SRC_ROOT, "primitives")),
    ...collectSourceFiles(path.join(SRC_ROOT, "templates")),
  ];
  const violations: string[] = [];
  // An interface and its namespace can share one public symbol in one module.
  const owners = new Map<string, Set<string>>();

  for (const file of files) {
    const rel = path.relative(SRC_ROOT, file).replaceAll("\\", "/");
    const source = readText(file);
    if (/from\s+["'][^"']*(\.\.\/)+(?:internal\/)?models\//u.test(source)) violations.push(`${rel}: imports models/`);
    if (/from\s+["'][^"']*internal\/part-templates\//u.test(source)) violations.push(`${rel}: imports internal/part-templates/`);
    if (/from\s+["']@automovie\/(geometry|physics|compiler|human|kinematics|film|render|viewer|exchange|environments)/u.test(source)) {
      violations.push(`${rel}: imports engine package`);
    }
    if (/\bexport\s+(?:async\s+)?function\s+create\b/u.test(source)) violations.push(`${rel}: exports legacy create`);
    if (/\b(AutoMovieArchetypeDetail|AutoMovieArchetypePaint|AutoMovieArchetypeFamilies|AutoMovieArchetypeBand)\b/u.test(source)) {
      violations.push(`${rel}: references retired core symbol`);
    }
    for (const name of exportedIdentitiesOf(file)) {
      const list = owners.get(name) ?? new Set<string>();
      list.add(rel);
      owners.set(name, list);
    }
  }

  for (const [name, list] of owners) {
    if (list.size > 1) violations.push(`duplicate export ${name}: ${[...list].join(", ")}`);
  }

  assert.deepEqual(violations, []);
});

test("template internal helpers never runtime-import their own public template module", () => {
  const internalTemplatesRoot = path.join(SRC_ROOT, "internal/templates");
  const publicTemplatesRoot = path.join(SRC_ROOT, "templates");
  const cycles: string[] = [];

  for (const file of collectSourceFiles(internalTemplatesRoot)) {
    const rel = path.relative(internalTemplatesRoot, file).replaceAll("\\", "/");
    const slug = rel.split("/")[0];
    if (slug === undefined) continue;
    const source = readText(file);
    for (const match of source.matchAll(/^import\s+(?!type\s)[^;]*?from\s+["']([^"']*templates\/[^"']+)["']/gmu)) {
      const specifier = match[1]!;
      let target = path.resolve(path.dirname(file), specifier);
      if (!target.endsWith(".ts")) target = `${target}.ts`;
      if (!fs.existsSync(target) || !target.startsWith(publicTemplatesRoot + path.sep)) continue;
      if (readText(target).includes(`internal/templates/${slug}/`)) {
        cycles.push(`${rel} <-> ${path.relative(publicTemplatesRoot, target).replaceAll("\\", "/")}`);
      }
    }
  }

  assert.deepEqual(cycles, []);
});

test("legacy model, part-template and load-model tiers are removed from the package source", () => {
  const internalRoot = path.join(SRC_ROOT, "internal");
  const entries = fs.readdirSync(internalRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual(entries, ["primitives", "templates", "test"]);
  for (const removed of [
    "models",
    "internal/models",
    "internal/part-templates",
    "internal/load-models",
  ]) assert.equal(fs.existsSync(path.join(SRC_ROOT, removed)), false, removed);
  const banned = /\b(AutoMovieArchetypeFamilies|AutoMovieArchetypeDetail|AutoMovieArchetypePaint|declareMechanismPart|declareDrawnPart|passedOn)\b/u;
  const violations: string[] = [];
  for (const file of collectSourceFiles(SRC_ROOT)) {
    const rel = path.relative(SRC_ROOT, file).replaceAll("\\", "/");
    if (rel.startsWith("internal/test/") || rel.endsWith(".test.ts")) continue;
    const source = readText(file);
    if (banned.test(source)) violations.push(`${rel}: banned legacy symbol`);
    for (const match of source.matchAll(/(?:from\s+|import\s*(?:\(\s*)?|require\s*\(\s*)["']([^"']+)["']/gu)) {
      const specifier = match[1]!;
      const target = specifier.startsWith(".")
        ? path.relative(SRC_ROOT, path.resolve(path.dirname(file), specifier)).replaceAll("\\", "/")
        : specifier.replace(/^@automovie\/archetypes\//u, "");
      if (/^internal\/(?!templates\/|primitives\/|test\/)/u.test(target) ||
          /(?:^|\/)internal\/(?:models|part-templates|load-models)(?:\/|$)/u.test(target))
        violations.push(`${rel}: imports legacy internal tree via ${specifier}`);
    }
  }
  assert.deepEqual(violations, []);
});

/** Read actual module references, including type imports and side effects. */
function moduleNames(api: API, file: string, source: string): string[] {
  const names: string[] = [];
  const parsed = api.createSourceFile(file, source);
  function visit(node: ts.Node): void {
    let target: ts.Node | undefined;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) target = node.moduleSpecifier;
    else if (ts.isExternalModuleReference(node)) target = node.expression;
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) target = node.argument.literal;
    else if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
      (ts.isIdentifier(node.expression) && node.expression.text === "require"))) {
      target = node.arguments[0];
      if (!target || !ts.isStringLiteralLikeNode(target)) names.push("<unresolved module>");
    }
    if (target && ts.isStringLiteralLikeNode(target)) names.push(target.text);
    node.forEachChild(visit);
  }
  try {
    visit(parsed.sourceFile);
    return names;
  } finally {
    parsed.dispose();
  }
}

test("shipped source imports only @automovie/interface and relative modules", () => {
  const violations: string[] = [];
  const api = new API({ cwd: PACKAGE_ROOT });
  try {
    assert.deepEqual(moduleNames(api, "references.ts", [
      'type Field = Data["from"];',
      'import "effect";',
      'export { x } from "reexport";',
      'type T = import("types").T;',
      'void import("lazy");',
      'require("common");',
      'void import(computed);',
    ].join("\n")), ["effect", "reexport", "types", "lazy", "common", "<unresolved module>"]);
    for (const file of collectSourceFiles(SRC_ROOT)) {
      const rel = path.relative(SRC_ROOT, file).replaceAll("\\", "/");
      if (rel.startsWith("executable/") || rel.startsWith("internal/test/")) continue;
      for (const name of moduleNames(api, file, readText(file)))
        if (!name.startsWith("./") && !name.startsWith("../") && name !== "@automovie/interface")
          violations.push(`${rel}: ${name}`);
    }
  } finally {
    api.close();
  }
  assert.deepEqual(violations, []);
});

test("public and internal helper layers are runtime-acyclic", () => {
  const roots = [
    path.join(SRC_ROOT, "primitives"),
    path.join(SRC_ROOT, "templates"),
    path.join(SRC_ROOT, "internal/primitives"),
    path.join(SRC_ROOT, "internal/templates"),
  ];
  const files = roots.flatMap((root) => collectSourceFiles(root))
    .filter((file) => path.basename(file) !== "index.ts");
  const fileSet = new Set(files);
  const graph = new Map<string, string[]>();
  const runtimeSpecifiers = (file: string): string[] => {
    const found: string[] = [];
    for (const line of readText(file).split(/\r?\n/u)) {
      if (/^(?:import|export)\s+type\b/u.test(line)) continue;
      for (const match of line.matchAll(/\bfrom\s+["']([^"']+)["']/gu)) found.push(match[1]!);
      for (const match of line.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/gu)) found.push(match[1]!);
    }
    return found;
  };
  for (const file of files) {
    const edges: string[] = [];
    for (const specifier of runtimeSpecifiers(file)) {
      if (!specifier.startsWith(".")) continue;
      const base = path.resolve(path.dirname(file), specifier);
      const target = [base, `${base}.ts`, path.join(base, "index.ts")]
        .find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
      if (target && fileSet.has(target)) edges.push(target);
    }
    graph.set(file, edges);
  }
  const state = new Map<string, number>();
  const cycles: string[] = [];
  const visit = (file: string, trail: string[]): void => {
    if (state.get(file) === 1) {
      cycles.push([...trail, file].map((one) => path.relative(SRC_ROOT, one).replaceAll("\\", "/")).join(" -> "));
      return;
    }
    if (state.get(file) === 2) return;
    state.set(file, 1);
    for (const next of graph.get(file) ?? []) visit(next, [...trail, file]);
    state.set(file, 2);
  };
  for (const file of files) if (!state.get(file)) visit(file, []);
  assert.deepEqual(cycles, []);
});

test("evidence configuration and package manifest enforce the two-layer contract without legacy subpaths", () => {
  const configText = readText(path.join(PACKAGE_ROOT, "evidence.config.ts"));
  for (const required of [
    'name: "archetype primitives"',
    'name: "archetype templates"',
    'files: ["primitives/**/*.ts", "!**/*.test.ts"]',
    'files: ["templates/**/*.ts", "!**/*.test.ts"]',
    'evidenceFiles: ["predicate/primitives/**/*.md"]',
    'evidenceFiles: ["predicate/templates/**/*.md"]',
    'files: [".agents/skills/contracts/primitives.md"]',
    'files: [".agents/skills/contracts/templates.md"]',
    'symbol: "h2"',
    "checklist: true",
    "noEvidenceExclude: true",
  ]) {
    assert.ok(configText.includes(required), `evidence.config.ts missing ${required}`);
  }
  assert.equal(/disabled\s*:\s*true/u.test(configText), false);
  assert.equal(configText.includes("models"), false);

  const manifest = JSON.parse(readText(path.join(PACKAGE_ROOT, "package.json"))) as {
    readonly publishConfig: { readonly exports: Readonly<Record<string, unknown>> };
  };
  assert.ok("." in manifest.publishConfig.exports);
  assert.equal("./garment" in manifest.publishConfig.exports, false);
});

test("cross-domain templates compose into unified part models and garment drafts", () => {
  const carAssembly = AutoMovieArchetypeCar.part();
  assert.equal(carAssembly.type, "assembly");
  const carModel = AutoMovieArchetypePart.model(
    "roadCar",
    AutoMovieArchetypePart.use(carAssembly, {
      detail: "high",
      coats: { ".": "#335577" },
    }),
  );
  assert.equal(carModel.type, "part-model");
  assert.equal(carModel.id, "roadCar");
  assert.equal(carModel.root.detail, "high");

  const mugAssembly = AutoMovieArchetypeDrinkware.part({
    kind: "mug",
    fill: 0.5,
    fracture: 12,
  });
  assert.equal(mugAssembly.type, "assembly");
  const mugModel = AutoMovieArchetypePart.model(
    "filledMug",
    AutoMovieArchetypePart.use(mugAssembly),
  );
  assert.equal(mugModel.type, "part-model");
  assert.equal(mugModel.id, "filledMug");

  const horseAssembly = AutoMovieArchetypeHorse.part({
    withersHeight: 1.72,
    girth: 2.04,
    massKg: 640,
  });
  assert.equal(horseAssembly.type, "assembly");
  const horseModel = AutoMovieArchetypePart.model(
    "mare",
    AutoMovieArchetypePart.use(horseAssembly, { detail: "low" }),
  );
  assert.equal(horseModel.type, "part-model");
  assert.equal(horseModel.id, "mare");

  const doorAssembly = AutoMovieArchetypeDoor.part({
    kind: "hinged",
    hardware: "lever",
  });
  assert.equal(doorAssembly.type, "assembly");
  assert.ok(doorAssembly.ports !== undefined && Object.keys(doorAssembly.ports).length > 0);

  const faultyMug = AutoMovieArchetypeDrinkware.part({
    kind: "mug",
    height: -1,
  });
  assert.equal(faultyMug.type, "assembly");

  const glove = AutoMovieArchetypeHandwear.draft(undefined, {
    kind: "full",
    side: "left",
    palm: 0.1,
    thumbBase: 0.03,
    thumb: { width: 0.025, length: 0.06, gusset: 0.01 },
    fingers: [
      { width: 0.022, length: 0.075, gusset: 0.008 },
      { width: 0.023, length: 0.082, gusset: 0.008 },
      { width: 0.021, length: 0.077, gusset: 0.008 },
      { width: 0.018, length: 0.06, gusset: 0.007 },
    ],
    allowance: 0.003,
    density: 0.18,
  });
  assert.equal(glove.type, "garment");
  assert.ok(glove.name.length > 0);
});
