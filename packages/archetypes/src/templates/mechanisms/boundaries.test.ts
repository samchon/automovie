import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

const MECHANISMS_ROOT = path.resolve(__dirname);
const TEMPLATES_ROOT = path.resolve(__dirname, "..");
const PRIMITIVES_ROOT = path.resolve(__dirname, "../../primitives");
const INTERNAL_TEMPLATES_ROOT = path.resolve(__dirname, "../../internal/templates");
const MODELS_ROOT = path.resolve(__dirname, "../../internal/models");

const EXPECTED_EXPORTS = [
  "AutoMovieArchetypeArticulatedBody",
  "AutoMovieArchetypeBranchingPlant",
  "AutoMovieArchetypeChain",
  "AutoMovieArchetypeContainer",
  "AutoMovieArchetypeCourse",
  "AutoMovieArchetypeEnclosure",
  "AutoMovieArchetypeFlex",
  "AutoMovieArchetypeFrame",
  "AutoMovieArchetypeGarmentBlock",
  "AutoMovieArchetypeHeldTool",
  "AutoMovieArchetypeKeyField",
  "AutoMovieArchetypeLeaves",
  "AutoMovieArchetypePosed",
  "AutoMovieArchetypeRotor",
  "AutoMovieArchetypeRunner",
  "AutoMovieArchetypeShell",
  "AutoMovieArchetypeSkin",
  "AutoMovieArchetypeSlides",
  "AutoMovieArchetypeTensionMechanism",
  "AutoMovieArchetypeTether",
  "AutoMovieArchetypeVesselHull",
  "AutoMovieArchetypeWayPassage",
  "AutoMovieArchetypeWheeledChassis",
  "IAutoMovieArchetypeMounted",
  "IRotorMember",
] as const;

const OWN_1B_DIRS = [
  "articulated-body",
  "branching-plant",
  "container",
  "enclosure",
  "garment-block",
  "tension-mechanism",
  "vessel-hull",
  "way-passage",
  "wheeled-chassis",
] as const;

function filesUnder(root: string): string[] {
  if (!fs.existsSync(root)) return [];
  const found: string[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) found.push(...filesUnder(target));
    else if (entry.isFile() && entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
      found.push(target);
    }
  }
  return found.sort();
}

function specifiersOf(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  const found: string[] = [];
  for (const pattern of [
    /\bfrom\s+["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g,
    /^\s*import\s+["']([^"']+)["']/gm,
  ]) {
    for (const match of source.matchAll(pattern)) found.push(match[1]!);
  }
  return found;
}

function resolveRelative(from: string, specifier: string): string {
  const base = path.resolve(path.dirname(from), specifier);
  const candidates = [base, `${base}.ts`, path.join(base, "index.ts")];
  return candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ?? base;
}

function inside(parent: string, child: string): boolean {
  const relative = path.relative(parent, child);
  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
}

function exportedNamesOf(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  const names = new Set<string>();
  for (const match of source.matchAll(
    /^export\s+(?:declare\s+)?(?:namespace|type|interface|function|class|const|enum)\s+([A-Za-z0-9_]+)/gm,
  )) {
    names.add(match[1]!);
  }
  return [...names];
}

test("mechanisms barrel exports exactly the 23 general templates and 2 shared types without colliding with primitives", () => {
  const publicFiles = filesUnder(MECHANISMS_ROOT).filter((file) => path.basename(file) !== "index.ts");
  const owners = new Map<string, string[]>();
  for (const file of publicFiles) {
    for (const name of exportedNamesOf(file)) {
      owners.set(name, [...(owners.get(name) ?? []), path.relative(MECHANISMS_ROOT, file)]);
    }
  }
  const expected = [...EXPECTED_EXPORTS].sort();
  assert.deepEqual([...owners.keys()].sort(), expected);
  for (const name of expected) {
    assert.equal(owners.get(name)?.length, 1, `${name} must have one public file`);
  }

  const primitiveExports = new Set<string>();
  for (const file of filesUnder(PRIMITIVES_ROOT)) {
    if (path.basename(file) === "index.ts") continue;
    for (const name of exportedNamesOf(file)) primitiveExports.add(name);
  }
  const collisions = expected.filter((name) => primitiveExports.has(name));
  assert.deepEqual(collisions, []);
});

test("mechanisms and their internal helpers import only @automovie/interface, public primitives, public mechanisms and own helpers", () => {
  const publicFiles = filesUnder(MECHANISMS_ROOT).filter((file) => path.basename(file) !== "index.ts");
  const publicSet = new Set(publicFiles);
  const root1AHelpers = fs.readdirSync(INTERNAL_TEMPLATES_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".ts") && entry.name !== "IMountedPart.ts" && entry.name !== "declareHandCart.ts")
    .map((entry) => path.join(INTERNAL_TEMPLATES_ROOT, entry.name));
  const root1ASet = new Set(root1AHelpers);
  const violations: string[] = [];

  for (const file of publicFiles) {
    for (const specifier of specifiersOf(file)) {
      if (!specifier.startsWith(".")) {
        if (specifier !== "@automovie/interface") {
          violations.push(`${path.relative(MECHANISMS_ROOT, file)}: ${specifier}`);
        }
        continue;
      }
      const target = resolveRelative(file, specifier);
      if (inside(MODELS_ROOT, target)) {
        violations.push(`${path.relative(MECHANISMS_ROOT, file)}: legacy model ${specifier}`);
      } else if (publicSet.has(target) || inside(PRIMITIVES_ROOT, target)) {
        continue;
      } else if (root1ASet.has(target)) {
        continue;
      } else if (OWN_1B_DIRS.some((dir) => inside(path.join(INTERNAL_TEMPLATES_ROOT, dir), target))) {
        continue;
      } else {
        violations.push(`${path.relative(MECHANISMS_ROOT, file)}: disallowed ${specifier}`);
      }
    }
  }

  for (const file of root1AHelpers) {
    for (const specifier of specifiersOf(file)) {
      if (!specifier.startsWith(".")) {
        if (specifier !== "@automovie/interface") {
          violations.push(`${path.relative(INTERNAL_TEMPLATES_ROOT, file)}: ${specifier}`);
        }
        continue;
      }
      const target = resolveRelative(file, specifier);
      if (root1ASet.has(target) || publicSet.has(target) || inside(PRIMITIVES_ROOT, target)) continue;
      violations.push(`${path.relative(INTERNAL_TEMPLATES_ROOT, file)}: disallowed ${specifier}`);
    }
  }

  for (const dir of OWN_1B_DIRS) {
    const ownerRoot = path.join(INTERNAL_TEMPLATES_ROOT, dir);
    for (const file of filesUnder(ownerRoot)) {
      for (const specifier of specifiersOf(file)) {
        if (!specifier.startsWith(".")) {
          if (specifier !== "@automovie/interface") {
            violations.push(`${path.relative(INTERNAL_TEMPLATES_ROOT, file)}: ${specifier}`);
          }
          continue;
        }
        const target = resolveRelative(file, specifier);
        if (inside(ownerRoot, target) || publicSet.has(target) || inside(PRIMITIVES_ROOT, target)) continue;
        violations.push(`${path.relative(INTERNAL_TEMPLATES_ROOT, file)}: cross-builder or disallowed ${specifier}`);
      }
    }
  }

  assert.deepEqual(violations, []);
});

test("mechanisms public imports are acyclic", () => {
  const publicFiles = filesUnder(MECHANISMS_ROOT).filter((file) => path.basename(file) !== "index.ts");
  const publicSet = new Set(publicFiles);
  const graph = new Map<string, string[]>();
  for (const file of publicFiles) {
    const edges: string[] = [];
    for (const specifier of specifiersOf(file)) {
      if (!specifier.startsWith(".")) continue;
      const target = resolveRelative(file, specifier);
      if (publicSet.has(target)) edges.push(target);
    }
    graph.set(file, edges);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cycles: string[] = [];
  const visit = (file: string, trail: string[]): void => {
    if (visiting.has(file)) {
      cycles.push([...trail, file].map((one) => path.relative(TEMPLATES_ROOT, one)).join(" -> "));
      return;
    }
    if (visited.has(file)) return;
    visiting.add(file);
    for (const next of graph.get(file) ?? []) visit(next, [...trail, file]);
    visiting.delete(file);
    visited.add(file);
  };
  for (const file of publicFiles) visit(file, []);
  assert.deepEqual(cycles, []);
});
