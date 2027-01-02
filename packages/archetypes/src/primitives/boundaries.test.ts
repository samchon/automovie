import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

const PUBLIC_ROOT = path.resolve(__dirname);
const INTERNAL_ROOT = path.resolve(__dirname, "../internal/primitives");
const TEMPLATES_ROOT = path.resolve(__dirname, "../templates");

const EXPECTED_EXPORTS = [
  "AutoMovieArchetypePart",
  "AutoMovieArchetypeDraw",
  "AutoMovieArchetypeMeasure",
  "AutoMovieArchetypeLocalFrame",
  "AutoMovieArchetypeBlock",
  "AutoMovieArchetypeBar",
  "AutoMovieArchetypePlate",
  "AutoMovieArchetypeTurned",
  "AutoMovieArchetypeTaper",
  "AutoMovieArchetypeCase",
  "AutoMovieArchetypeHoop",
  "AutoMovieArchetypeBlade",
  "AutoMovieArchetypeOutline",
  "AutoMovieArchetypeStone",
  "AutoMovieArchetypeCluster",
  "AutoMovieArchetypeSketch",
  "AutoMovieArchetypeFinish",
  "IAutoMovieArchetypeSolid",
  "AutoMovieArchetypeCord",
  "AutoMovieArchetypeSheet",
  "AutoMovieArchetypeNet",
  "AutoMovieArchetypeCushion",
  "AutoMovieArchetypeSpanLine",
  "AutoMovieArchetypeFilling",
  "AutoMovieArchetypeStream",
  "AutoMovieArchetypeLamp",
  "AutoMovieArchetypePull",
  "AutoMovieArchetypeFormMorph",
  "AutoMovieArchetypeBeam",
  "AutoMovieArchetypeMatter",
  "AutoMovieArchetypeSoundAbsorption",
  "AutoMovieArchetypeUnits",
  "AutoMovieArchetypeContact",
  "AutoMovieArchetypeContactSurface",
  "AutoMovieArchetypeFit",
  "AutoMovieArchetypeBandRoll",
  "AutoMovieArchetypeCoupling",
  "AutoMovieArchetypeGarmentPiece",
  "AutoMovieArchetypeGarmentSeam",
  "AutoMovieArchetypeGarmentClosure",
  "AutoMovieArchetypeGarmentFabric",
  "AutoMovieArchetypeGarmentSite",
  "AutoMovieArchetypeGarmentMeasure",
  "AutoMovieArchetypeGarmentDraft",
  "AutoMovieArchetypeGarmentBand",
  "AutoMovieArchetypeGarmentChart",
  "AutoMovieArchetypeGarmentDart",
  "AutoMovieArchetypeGarmentFastening",
  "AutoMovieArchetypeGarmentStrap",
  "AutoMovieArchetypeSeamJoin",
  "AutoMovieArchetypeDressing",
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

function textOf(file: string): string {
  return fs.readFileSync(file, "utf8");
}

function specifiersOf(file: string): string[] {
  const source = textOf(file);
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

function isIndex(file: string): boolean {
  return path.basename(file) === "index.ts";
}

function exportedNamesOf(file: string): string[] {
  const source = textOf(file);
  const names: string[] = [];
  for (const match of source.matchAll(
    /^export\s+(?:declare\s+)?(?:namespace|type|interface|function|class|const|enum)\s+([A-Za-z0-9_]+)/gm,
  )) {
    names.push(match[1]!);
  }
  return [...new Set(names)];
}

function activePublicFiles(): Set<string> {
  const queue = [path.join(PUBLIC_ROOT, "index.ts")];
  const seen = new Set<string>();
  const active = new Set<string>();
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (seen.has(file) || !fs.existsSync(file)) continue;
    seen.add(file);
    if (!isIndex(file)) active.add(file);
    for (const specifier of specifiersOf(file)) {
      if (!specifier.startsWith(".")) continue;
      const target = resolveRelative(file, specifier);
      if (inside(PUBLIC_ROOT, target) && fs.existsSync(target) && fs.statSync(target).isFile()) {
        queue.push(target);
      }
    }
  }
  return active;
}

function activeInternalDirectories(publicFiles: Set<string>): string[] {
  const owners = new Set<string>();
  for (const file of publicFiles) {
    for (const specifier of specifiersOf(file)) {
      if (!specifier.startsWith(".")) continue;
      const target = resolveRelative(file, specifier);
      if (!inside(INTERNAL_ROOT, target)) continue;
      const [owner] = path.relative(INTERNAL_ROOT, target).split(path.sep);
      if (owner !== undefined) owners.add(owner);
    }
  }
  return [...owners].sort();
}

test("the barrel exports exactly the 51 primitive names from one public file each", () => {
  const active = activePublicFiles();
  const owners = new Map<string, string[]>();
  for (const file of active) {
    for (const name of exportedNamesOf(file)) {
      const list = owners.get(name) ?? [];
      list.push(file);
      owners.set(name, list);
    }
  }
  const expected = [...EXPECTED_EXPORTS].sort();
  assert.equal(new Set(expected).size, 51);
  assert.deepEqual([...owners.keys()].sort(), expected);
  for (const name of expected) {
    assert.equal(owners.get(name)?.length, 1, `${name} must have one active public file`);
  }
});

test("active primitive imports use only @automovie/interface, own helpers and public primitives", () => {
  const active = activePublicFiles();
  const internalDirectories = activeInternalDirectories(active);
  const activeInternal = internalDirectories.flatMap((owner) => filesUnder(path.join(INTERNAL_ROOT, owner)));
  const publicSet = new Set(active);
  const internalSet = new Set(activeInternal);
  const violations: string[] = [];

  for (const file of active) {
    const ownDirectories = new Set<string>();
    for (const specifier of specifiersOf(file)) {
      if (!specifier.startsWith(".")) {
        if (specifier !== "@automovie/interface") violations.push(`${path.relative(PUBLIC_ROOT, file)}: ${specifier}`);
        continue;
      }
      const target = resolveRelative(file, specifier);
      if (publicSet.has(target)) continue;
      if (inside(INTERNAL_ROOT, target)) {
        const relative = path.relative(INTERNAL_ROOT, target);
        const [directory] = relative.split(path.sep);
        if (!directory || relative === directory || !internalSet.has(target)) {
          violations.push(`${path.relative(PUBLIC_ROOT, file)}: helper outside an own directory ${specifier}`);
          continue;
        }
        ownDirectories.add(directory);
        continue;
      }
      if (inside(PUBLIC_ROOT, target) && isIndex(target) && fs.existsSync(target)) continue;
      violations.push(`${path.relative(PUBLIC_ROOT, file)}: disallowed target ${specifier}`);
    }
    if (ownDirectories.size > 1) {
      violations.push(`${path.relative(PUBLIC_ROOT, file)}: private helpers span ${[...ownDirectories].join(", ")}`);
    }
  }

  for (const owner of internalDirectories) {
    const ownerRoot = path.join(INTERNAL_ROOT, owner);
    for (const file of filesUnder(ownerRoot)) {
      for (const specifier of specifiersOf(file)) {
        if (!specifier.startsWith(".")) {
          if (specifier !== "@automovie/interface") violations.push(`${path.relative(INTERNAL_ROOT, file)}: ${specifier}`);
          continue;
        }
        const target = resolveRelative(file, specifier);
        if (inside(ownerRoot, target)) continue;
        if (inside(PUBLIC_ROOT, target) && fs.existsSync(target)) continue;
        if (inside(INTERNAL_ROOT, target)) {
          violations.push(`${path.relative(INTERNAL_ROOT, file)}: cross-builder helper ${specifier}`);
        } else {
          violations.push(`${path.relative(INTERNAL_ROOT, file)}: disallowed target ${specifier}`);
        }
      }
    }
  }

  assert.deepEqual(violations, []);
});

test("active public primitive imports are acyclic and do not collide with template exports", () => {
  const active = activePublicFiles();
  const graph = new Map<string, string[]>();
  for (const file of active) {
    const edges: string[] = [];
    for (const specifier of specifiersOf(file)) {
      if (!specifier.startsWith(".")) continue;
      const target = resolveRelative(file, specifier);
      if (active.has(target)) edges.push(target);
    }
    graph.set(file, edges);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cycles: string[] = [];
  const visit = (file: string, trail: string[]): void => {
    if (visiting.has(file)) {
      cycles.push([...trail, file].map((one) => path.relative(PUBLIC_ROOT, one)).join(" -> "));
      return;
    }
    if (visited.has(file)) return;
    visiting.add(file);
    for (const next of graph.get(file) ?? []) visit(next, [...trail, file]);
    visiting.delete(file);
    visited.add(file);
  };
  for (const file of active) visit(file, []);
  assert.deepEqual(cycles, []);

  const primitiveExports = new Set<string>();
  for (const file of active) {
    for (const name of exportedNamesOf(file)) primitiveExports.add(name);
  }
  const templateExports = new Set<string>();
  for (const file of filesUnder(TEMPLATES_ROOT)) {
    for (const name of exportedNamesOf(file)) templateExports.add(name);
  }
  const collisions = [...primitiveExports].filter((name) => templateExports.has(name)).sort();
  assert.deepEqual(collisions, []);
});
