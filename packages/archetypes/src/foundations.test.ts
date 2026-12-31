import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import * as root from "./index";
import {
  BUILDER_FUNCTION_NAME_COUNT,
  BUILDER_MODULE_COUNT,
  NON_BUILDER_MODULES,
  PRIMITIVE_DOMAIN_COUNTS,
  ROOT_IDENTITIES,
  TEMPLATE_DOMAIN_COUNTS,
  TYPE_ONLY_IDENTITIES,
  type IRootIdentity,
} from "./internal/test/foundations/ROOT_IDENTITIES";

const SRC_ROOT = __dirname;
const PRIMITIVES_ROOT = path.join(SRC_ROOT, "primitives");
const TEMPLATES_ROOT = path.join(SRC_ROOT, "templates");

function publicFiles(base: string): string[] {
  const found: string[] = [];
  for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
    const target = path.join(base, entry.name);
    if (entry.isDirectory()) found.push(...publicFiles(target));
    else if (entry.isFile() && entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") && entry.name !== "index.ts") {
      found.push(target);
    }
  }
  return found.sort();
}

function namesOfFile(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  const names = new Set<string>();
  for (const match of source.matchAll(
    /^export\s+(?:declare\s+)?(?:namespace|interface|type|const|function|class|enum)\s+([A-Za-z0-9_]+)/gm,
  )) names.add(match[1]!);
  return [...names];
}

function functionsOfFile(file: string): string[] {
  const source = fs.readFileSync(file, "utf8");
  return [...new Set(Array.from(
    source.matchAll(/export\s+function\s+([A-Za-z0-9_]+)/g),
    (match) => match[1]!,
  ))];
}

function checkRootIdentities(
  identities: readonly IRootIdentity[],
  runtimeKeys: readonly string[],
): string[] {
  const expected = identities.filter((entry) => entry.kind === "namespace").map((entry) => entry.name).sort();
  const actual = [...runtimeKeys].sort();
  const errors: string[] = [];
  if (expected.length !== actual.length) errors.push(`root count ${actual.length} != ${expected.length}`);
  for (const name of expected) if (!actual.includes(name)) errors.push(`missing root identity ${name}`);
  for (const name of actual) if (!expected.includes(name)) errors.push(`unexpected root identity ${name}`);
  return errors;
}

test("catalog counts match the reviewed 44/23/489 split", () => {
  const primitives = Object.values(PRIMITIVE_DOMAIN_COUNTS).reduce((sum, count) => sum + count, 0);
  const mechanisms = TEMPLATE_DOMAIN_COUNTS.mechanisms;
  const subject = Object.entries(TEMPLATE_DOMAIN_COUNTS)
    .filter(([domain]) => domain !== "mechanisms")
    .reduce((sum, [, count]) => sum + count, 0);
  const first = ["props", "architecture", "sport", "gym", "furniture", "music", "nature"] as const;
  const second = ["vehicles", "animals", "weapons", "garments"] as const;
  assert.equal(primitives, 44);
  assert.equal(mechanisms, 25, "23 mechanism templates and 2 shared types");
  assert.equal(first.reduce((sum, domain) => sum + TEMPLATE_DOMAIN_COUNTS[domain], 0), 381);
  assert.equal(second.reduce((sum, domain) => sum + TEMPLATE_DOMAIN_COUNTS[domain], 0), 108);
  assert.equal(subject, 489);
  assert.equal(ROOT_IDENTITIES.length, 558);
  assert.equal(new Set(ROOT_IDENTITIES.map(({ name }) => name)).size, 558);
  assert.equal(ROOT_IDENTITIES.filter(({ kind }) => kind === "namespace").length, 555);
  assert.deepEqual(
    ROOT_IDENTITIES.filter(({ kind }) => kind === "type").map(({ name }) => name).sort(),
    [...TYPE_ONLY_IDENTITIES].sort(),
  );
  assert.equal(TYPE_ONLY_IDENTITIES.length, 3);
});

test("root runtime identities equal the pinned 555 identities without substitution", () => {
  const runtime = Object.keys(root);
  assert.deepEqual(checkRootIdentities(ROOT_IDENTITIES, runtime), []);
  const first = ROOT_IDENTITIES.find(({ kind, domain }) => kind === "namespace" && domain === "props")!;
  const tampered = ROOT_IDENTITIES.map((entry) =>
    entry === first ? { ...entry, name: "AutoMovieArchetypeSameCountSubstitute" } : entry,
  );
  assert.equal(tampered.length, ROOT_IDENTITIES.length);
  assert.deepEqual(checkRootIdentities(tampered, runtime), [
    "missing root identity AutoMovieArchetypeSameCountSubstitute",
    `unexpected root identity ${first.name}`,
  ]);
});

test("every builder module exports functions and the non-builder set is explicit", () => {
  const files = [...publicFiles(PRIMITIVES_ROOT), ...publicFiles(TEMPLATES_ROOT)];
  const relative = (file: string) => path.relative(SRC_ROOT, file).replaceAll("\\", "/");
  const nonBuilders = new Set<string>(NON_BUILDER_MODULES);
  const builders = files.filter((file) => !nonBuilders.has(relative(file)));
  assert.equal(builders.length, BUILDER_MODULE_COUNT);
  let functionNames = 0;
  for (const file of builders) {
    const functions = functionsOfFile(file);
    assert.ok(functions.length > 0, `${relative(file)} declares no builder function`);
    functionNames += functions.length;
  }
  assert.equal(functionNames, BUILDER_FUNCTION_NAME_COUNT);
  for (const file of NON_BUILDER_MODULES) {
    assert.ok(fs.existsSync(path.join(SRC_ROOT, file)), `missing non-builder module ${file}`);
    assert.deepEqual(functionsOfFile(path.join(SRC_ROOT, file)), [], `${file} declares a builder function`);
  }
  for (const file of files) {
    const names = namesOfFile(file);
    assert.equal(names.length, 1, `${relative(file)} exports ${names.join(", ")}`);
    assert.ok(
      ROOT_IDENTITIES.some(({ name }) => name === names[0]),
      `${relative(file)} exports an unpinned identity ${names[0]}`,
    );
  }
});
