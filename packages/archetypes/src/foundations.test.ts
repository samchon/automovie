import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import * as root from "./index";
import { COMPOSITION_BUILDERS } from "./internal/test/foundations/COMPOSITION_BUILDERS";
import { COMMON_BUILDERS } from "./internal/test/foundations/COMMON_BUILDERS";
import { STANDALONE_BUILDERS } from "./internal/test/foundations/STANDALONE_BUILDERS";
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

const additions = { ...COMMON_BUILDERS, ...COMPOSITION_BUILDERS, ...STANDALONE_BUILDERS };
const current: readonly IRootIdentity[] = [
  ...ROOT_IDENTITIES,
  ...Object.keys(additions).map((file): IRootIdentity => ({
    name: path.basename(file, ".ts"),
    module: file.slice(file.indexOf("/") + 1),
    domain: file.split("/")[1]!,
    kind: "namespace",
  })),
];

test("common builders add exactly sixteen providers and nineteen callable names", () => {
  const entries = Object.entries(COMMON_BUILDERS);
  assert.equal(entries.length, 16);
  assert.equal(entries.flatMap(([, methods]) => methods).length, 19);
  assert.equal(new Set(current.slice(0, 574).map(({ name }) => name)).size, 574);
  const composition = Object.entries(COMPOSITION_BUILDERS);
  assert.equal(composition.length, 4);
  assert.equal(composition.flatMap(([, methods]) => methods).length, 9);
  const standalone = Object.entries(STANDALONE_BUILDERS);
  assert.equal(standalone.length, 2);
  assert.equal(standalone.flatMap(([, methods]) => methods).length, 2);
  assert.equal(new Set(current.slice(0, 578).map(({ name }) => name)).size, 578);
  assert.equal(new Set(current.map(({ name }) => name)).size, 580);
  for (const [file, methods] of [...entries, ...composition]) {
    const name = path.basename(file, ".ts");
    assert.deepEqual(functionsOfFile(path.resolve(__dirname, file)).sort(), [...methods].sort(), file);
    const provider = root[name as keyof typeof root];
    assert.deepEqual(Object.keys(provider).sort(), [...methods].sort(), name);
    for (const method of methods) assert.equal(typeof Reflect.get(provider, method), "function", method);
  }
  for (const [file, methods] of standalone) {
    const name = path.basename(file, ".ts");
    assert.deepEqual(functionsOfFile(path.resolve(__dirname, file)).sort(), [...methods].sort(), file);
    const provider = root[name as keyof typeof root];
    const callable = Object.keys(provider).filter((key) => typeof Reflect.get(provider, key) === "function").sort();
    assert.deepEqual(callable, [...methods].sort(), name);
  }
});

const SRC_ROOT = __dirname;
const PRIMITIVES_ROOT = path.join(SRC_ROOT, "primitives");
const TEMPLATES_ROOT = path.join(SRC_ROOT, "templates");
const PRIMITIVE_DOMAINS = new Set(Object.keys(PRIMITIVE_DOMAIN_COUNTS));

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

function actualByDomain(): ReadonlyMap<string, readonly { readonly name: string; readonly module: string }[]> {
  const groups = new Map<string, { name: string; module: string }[]>();
  for (const base of [PRIMITIVES_ROOT, TEMPLATES_ROOT]) {
    for (const file of publicFiles(base)) {
      const module = path.relative(base, file).replaceAll("\\", "/");
      const domain = module.split("/")[0]!;
      const group = groups.get(domain) ?? [];
      for (const name of namesOfFile(file)) group.push({ name, module });
      groups.set(domain, group);
    }
  }
  return groups;
}

function checkDomainGroups(
  identities: readonly IRootIdentity[],
  actual: ReadonlyMap<string, readonly { readonly name: string; readonly module: string }[]>,
): string[] {
  const errors: string[] = [];
  const domains = new Set([...identities.map(({ domain }) => domain), ...actual.keys()]);
  for (const domain of [...domains].sort()) {
    const expected = identities.filter((entry) => entry.domain === domain);
    const found = actual.get(domain) ?? [];
    const expectedNames = expected.map(({ name }) => name).sort();
    const actualNames = found.map(({ name }) => name).sort();
    if (expectedNames.length !== actualNames.length)
      errors.push(`${domain}: count ${actualNames.length} != ${expectedNames.length}`);
    for (const name of expectedNames) if (!actualNames.includes(name)) errors.push(`${domain}: missing ${name}`);
    for (const name of actualNames) if (!expectedNames.includes(name)) errors.push(`${domain}: unexpected ${name}`);
    for (const entry of expected) {
      const module = found.find(({ name }) => name === entry.name)?.module;
      if (module !== undefined && module !== entry.module)
        errors.push(`${domain}: ${entry.name} module ${module} != ${entry.module}`);
    }
  }
  return errors.sort();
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

test("public exports grouped by domain equal the pinned manifest without substitution or swap", () => {
  const actual = actualByDomain();
  assert.deepEqual(checkDomainGroups(current, actual), []);
  const groups = [...actual.entries()].map(([domain, rows]) => [domain, rows.length] as const).sort();
  assert.equal(groups.reduce((sum, [, count]) => sum + count, 0), 580);

  // Same-count rename inside one domain fails.
  const first = ROOT_IDENTITIES.find(({ kind, domain }) => kind === "namespace" && domain === "props")!;
  const renamed = current.map((entry) =>
    entry === first ? { ...entry, name: "AutoMovieArchetypeSameCountSubstitute" } : entry,
  );
  assert.ok(checkDomainGroups(renamed, actual).some((error) => error.includes("AutoMovieArchetypeSameCountSubstitute")));

  // Moving one builder to another domain while keeping counts fails.
  const other = ROOT_IDENTITIES.find(({ kind, domain, name }) =>
    kind === "namespace" && domain === "architecture" && name !== first.name)!;
  const swapped = current.map((entry) =>
    entry === first ? { ...entry, domain: other.domain, module: other.module }
      : entry === other ? { ...entry, domain: first.domain, module: first.module }
      : entry,
  );
  assert.ok(checkDomainGroups(swapped, actual).length > 0);
});

test("root runtime identities retain all 555 original and 22 added providers without substitution", () => {
  const runtime = Object.keys(root);
  assert.deepEqual(checkRootIdentities(current, runtime), []);
  const first = ROOT_IDENTITIES.find(({ kind, domain }) => kind === "namespace" && domain === "props")!;
  const tampered = current.map((entry) =>
    entry === first ? { ...entry, name: "AutoMovieArchetypeSameCountSubstitute" } : entry,
  );
  assert.equal(tampered.length, current.length);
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
  assert.equal(builders.length, 574);
  assert.equal(builders.filter((file) => !Object.hasOwn(STANDALONE_BUILDERS, relative(file))).length, 572);
  assert.equal(
    builders.filter((file) => !Object.hasOwn(COMPOSITION_BUILDERS, relative(file)) && !Object.hasOwn(STANDALONE_BUILDERS, relative(file))).length,
    568,
  );
  assert.equal(builders.filter((file) => !Object.hasOwn(additions, relative(file))).length, BUILDER_MODULE_COUNT);
  let functionNames = 0;
  let originalNames = 0;
  let earlierNames = 0;
  for (const file of builders) {
    const functions = functionsOfFile(file);
    assert.ok(functions.length > 0, `${relative(file)} declares no builder function`);
    functionNames += functions.length;
    if (!Object.hasOwn(COMPOSITION_BUILDERS, relative(file)) && !Object.hasOwn(STANDALONE_BUILDERS, relative(file))) {
      earlierNames += functions.length;
    }
    if (!Object.hasOwn(additions, relative(file))) originalNames += functions.length;
  }
  assert.equal(originalNames, BUILDER_FUNCTION_NAME_COUNT);
  assert.equal(earlierNames, 845);
  assert.equal(functionNames, 856);
  for (const file of NON_BUILDER_MODULES) {
    const domain = file.split("/")[1]!;
    const base = PRIMITIVE_DOMAINS.has(domain) ? PRIMITIVES_ROOT : TEMPLATES_ROOT;
    const module = path.relative(base, path.join(SRC_ROOT, file)).replaceAll("\\", "/");
    assert.ok(fs.existsSync(path.join(SRC_ROOT, file)), `missing non-builder module ${file}`);
    assert.deepEqual(functionsOfFile(path.join(SRC_ROOT, file)), [], `${file} declares a builder function`);
    assert.ok(ROOT_IDENTITIES.some(({ module: pinned }) => pinned === module), `${file} not in manifest`);
  }
  for (const file of files) {
    const names = namesOfFile(file);
    assert.equal(names.length, 1, `${relative(file)} exports ${names.join(", ")}`);
    assert.ok(
      current.some(({ name }) => name === names[0]),
      `${relative(file)} exports an unpinned identity ${names[0]}`,
    );
  }
});
