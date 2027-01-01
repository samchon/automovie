import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { parse } from "yaml";

import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";
import { PACKAGE_ROOT } from "../PACKAGE_ROOT";

interface IManifest {
  name: string;
  version?: string;
  private?: boolean;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

interface IScaffoldFile {
  source: string;
  target: string;
}

const root: string = path.resolve(PACKAGE_ROOT, "../..");
const readJson = <Value>(file: string): Value =>
  JSON.parse(fs.readFileSync(file, "utf8")) as Value;

function compareCodeUnits(a: string, b: string): number {
  return Number(a > b) - Number(a < b);
}

function trackedFiles(directory: string): string[] {
  return execFileSync("git", ["ls-files", "-z"], { cwd: directory, encoding: "utf8" })
    .split("\0")
    .filter((file: string): boolean => file.length > 0 && fs.existsSync(path.join(directory, file)));
}

function publishedManifests(): IManifest[] {
  const directory = path.join(root, "packages");
  return execFileSync("git", ["ls-files", "-z", "*/package.json"], { cwd: directory, encoding: "utf8" })
    .split("\0")
    .filter((file) => /^[^/]+\/package\.json$/u.test(file) && fs.existsSync(path.join(directory, file)))
    .map((file) => readJson<IManifest>(path.join(directory, file)))
    .filter((manifest) => manifest.private !== true);
}

/** Independently enumerate tracked scaffold inputs and expanded skill placeholders. */
function independentScaffoldLayers(): Record<"instructions" | "production" | "workspace", IScaffoldFile[]> {
  const layers: Record<"instructions" | "production" | "workspace", IScaffoldFile[]> = {
    instructions: [], production: [], workspace: [],
  };
  const skills: string[] = trackedFiles(path.join(root, ".agents/skills")).sort(compareCodeUnits);
  for (const file of trackedFiles(path.join(PACKAGE_ROOT, "scaffold")).sort(compareCodeUnits)) {
    const [layer, ...rest]: string[] = file.split("/");
    assert.ok(layer === "instructions" || layer === "production" || layer === "workspace",
      `scaffold/${file} belongs to a layer`);
    const relative: string = rest.join("/");
    const name: string = rest.at(-1)!;
    const placeholder: boolean = rest[0] === ".agents" && rest[1] === "skills" &&
      /^\$[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/u.test(name) && !rest.includes("");
    if (!placeholder) {
      layers[layer].push({
        source: `scaffold/${file}`,
        target: relative === "_gitignore" ? ".gitignore" : relative,
      });
      continue;
    }
    const item: string = [...rest.slice(2, -1), name.slice(1)].join("/");
    const matched: string[] = skills.filter((skill: string): boolean =>
      skill === item || skill.startsWith(item + "/"));
    assert.ok(matched.length > 0, `placeholder scaffold/${file} names tracked skills`);
    for (const skill of matched)
      layers[layer].push({ source: `generated/skills/${skill}`, target: `.agents/skills/${skill}` });
  }
  return layers;
}

test("generated catalogs match the published packages and repository ranges", (): void => {
  const generated: {
    automovie: string[];
    catalogs: { default: Record<string, string> };
    allowBuilds: Record<string, boolean>;
  } = readJson(path.join(PACKAGE_ROOT, "generated/pnpm-workspace.json"));
  const published: IManifest[] = publishedManifests();
  assert.ok(published.some(({ name }) => name === "automovie"));
  const names: string[] = published.map(({ name }) => name).sort();
  assert.deepEqual(generated.automovie, names);

  const needed: Set<string> = new Set();
  for (const name of Object.keys({
    ...readJson<IManifest>(path.join(PACKAGE_ROOT, "scaffold/production/package.json")).dependencies,
    ...readJson<IManifest>(path.join(PACKAGE_ROOT, "scaffold/production/package.json")).devDependencies,
    ...readJson<IManifest>(path.join(PACKAGE_ROOT, "scaffold/workspace/package.json")).dependencies,
    ...readJson<IManifest>(path.join(PACKAGE_ROOT, "scaffold/workspace/package.json")).devDependencies,
  }))
    if (!name.startsWith("@automovie/") && name !== "automovie") needed.add(name);
  for (const manifest of published)
    for (const name of Object.keys(manifest.peerDependencies ?? {}))
      if (!name.startsWith("@automovie/") && name !== "automovie") needed.add(name);

  const repository: {
    catalogs: Record<string, Record<string, string>>;
    allowBuilds: Record<string, boolean>;
  } = parse(fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8"));
  const defaults: Record<string, string> = {};
  for (const name of [...needed].sort()) {
    const ranges: string[] = [...new Set(
      Object.values(repository.catalogs).flatMap((catalog) =>
        catalog[name] === undefined ? [] : [catalog[name]!],
      ),
    )];
    assert.equal(ranges.length, 1, `${name} has one repository catalog range`);
    defaults[name] = ranges[0]!;
  }
  assert.deepEqual(generated.catalogs.default, defaults);
  const offered: Set<string> = new Set([...names, ...needed]);
  assert.deepEqual(
    generated.allowBuilds,
    Object.fromEntries(
      Object.entries(repository.allowBuilds).filter(([name]) => offered.has(name)),
    ),
  );
});

test("generated scaffold matches tracked inputs, expanded placeholders and member output", (): void => {
  const layers: Record<"instructions" | "production" | "workspace", IScaffoldFile[]> = readJson(
    path.join(PACKAGE_ROOT, "generated/scaffold.json"),
  );
  const expected: Record<"instructions" | "production" | "workspace", IScaffoldFile[]> =
    independentScaffoldLayers();
  assert.deepEqual(Object.keys(layers).sort(), ["instructions", "production", "workspace"]);
  assert.deepEqual(layers, expected);
  for (const entries of Object.values(layers)) {
    const targets: string[] = entries.map(({ target }) => target);
    assert.equal(new Set(targets).size, targets.length, "targets are unique");
    for (const { source } of entries) {
      assert.ok(fs.existsSync(path.join(PACKAGE_ROOT, source)), source);
      if (source.startsWith("generated/skills/")) {
        const original = fs.readFileSync(path.join(root, ".agents", source.slice("generated/".length)), "utf8");
        assert.deepEqual(fs.readFileSync(path.join(PACKAGE_ROOT, source)),
          Buffer.from(original.replace(/\r\n?/gu, "\n")), source);
      }
    }
  }
  // Omission control: dropping one tracked entry must no longer match the generated layers.
  const omitted: Record<"instructions" | "production" | "workspace", IScaffoldFile[]> =
    structuredClone(expected);
  omitted.production.pop();
  assert.notDeepEqual(omitted, layers);

  const instructions: string[] = layers.instructions.map(({ target }) => target);
  const production: string[] = layers.production.map(({ target }) => target);
  const workspace: string[] = layers.workspace.map(({ target }) => target);
  const builtProduction: Record<string, string> = AutoMovieCliScaffold.create({
    kind: "production", name: "demo", title: "Demo",
  });
  const builtWorkspace: Record<string, string> = AutoMovieCliScaffold.create({
    kind: "workspace", name: "demo", title: "Demo",
  });
  assert.deepEqual(Object.keys(builtProduction).sort(), [...instructions, ...production, "pnpm-workspace.yaml"].sort());
  assert.deepEqual(Object.keys(builtWorkspace).sort(), [...instructions, ...workspace, "pnpm-workspace.yaml"].sort());
  for (const files of [builtProduction, builtWorkspace])
    for (const [name, text] of Object.entries(files)) {
      assert.doesNotMatch(text, /\{\{(?:name|title|skills)\}\}/u, name);
    }
  const member: Record<string, string> = AutoMovieCliScaffold.create({
    kind: "workspace-production", name: "member", title: "Member", member: "films/first",
  });
  assert.deepEqual(Object.keys(member).sort(), [...production].sort());
  assert.ok(Object.values(member).some((text: string): boolean => text.includes("../../.agents/skills")));
  for (const [name, text] of Object.entries(member))
    assert.doesNotMatch(text, /\{\{(?:name|title|skills)\}\}/u, name);
});

/** Resolve a catalog alias against the repository catalogs. */
function resolveCatalogSpecifier(
  specifier: string,
  name: string,
  catalogs: Record<string, Record<string, string>>,
  cliVersion: string,
): string {
  if (specifier.startsWith("catalog:")) {
    const catalog: string = specifier.slice("catalog:".length);
    if (catalog.length === 0) {
      const ranges: string[] = [...new Set(
        Object.values(catalogs).flatMap((entries) => entries[name] === undefined ? [] : [entries[name]!]),
      )];
      assert.equal(ranges.length, 1, `${name} has one default range`);
      return ranges[0]!;
    }
    if (catalog === "automovie") return `^${cliVersion}`;
    const range: string | undefined = catalogs[catalog]?.[name];
    assert.ok(range !== undefined, `${name} in catalog ${catalog}`);
    return range;
  }
  return specifier;
}

type Version = [number, number, number];

function parseVersion(text: string): Version {
  const match = /^(\d+)\.(\d+)\.(\d+)$/u.exec(text);
  if (match === null) throw new Error(`unsupported version ${text}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareVersion(a: Version, b: Version): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** Minimal semver check for the caret and exact ranges used by published peers. */
function satisfies(version: string, range: string): boolean {
  const current = parseVersion(version);
  if (/^\d+\.\d+\.\d+$/u.test(range)) return compareVersion(current, parseVersion(range)) === 0;
  const match = /^\^(\d+)\.(\d+)\.(\d+)$/u.exec(range);
  if (match === null) throw new Error(`unsupported range ${range}`);
  const base: Version = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (compareVersion(current, base) < 0) return false;
  if (base[0] > 0) return current[0] === base[0];
  if (base[1] > 0) return current[0] === 0 && current[1] === base[1];
  return current[0] === 0 && current[1] === 0 && current[2] === base[2];
}

function rangeUpper(range: string): Version {
  if (/^\d+\.\d+\.\d+$/u.test(range)) {
    const exact = parseVersion(range);
    return [exact[0], exact[1], exact[2] + 1];
  }
  const match = /^\^(\d+)\.(\d+)\.(\d+)$/u.exec(range);
  if (match === null) throw new Error(`unsupported range ${range}`);
  const base: Version = [Number(match[1]), Number(match[2]), Number(match[3])];
  if (base[0] > 0) return [base[0] + 1, 0, 0];
  if (base[1] > 0) return [0, base[1] + 1, 0];
  return [0, 0, base[2] + 1];
}

function peerProblems(
  published: readonly IManifest[],
  declared: Readonly<Record<string, string>>,
  catalogs: Record<string, Record<string, string>>,
  versions: ReadonlyMap<string, string>,
  cliVersion: string,
): string[] {
  const problems: string[] = [];
  for (const manifest of published)
    for (const [peer, range] of Object.entries(manifest.peerDependencies ?? {})) {
      const optional: boolean = manifest.peerDependenciesMeta?.[peer]?.optional === true;
      if (declared[peer] === undefined) {
        if (!optional) problems.push(`${manifest.name} requires peer ${peer}`);
        continue;
      }
      let effectivePeer: string = range;
      if (range.startsWith("workspace:")) {
        const peerVersion: string = versions.get(peer) ?? "";
        if (peerVersion.length === 0) {
          problems.push(`${manifest.name} peer ${peer} has no published version`);
          continue;
        }
        effectivePeer = range === "workspace:*" ? peerVersion : `${range.slice("workspace:".length)}${peerVersion}`;
      } else {
        effectivePeer = resolveCatalogSpecifier(range, peer, catalogs, cliVersion);
      }
      const installed: string = resolveCatalogSpecifier(declared[peer]!, peer, catalogs, cliVersion);
      const versionMatch = /^\^?(\d+\.\d+\.\d+)$/u.exec(installed);
      const peerMatch = /^\^?(\d+\.\d+\.\d+)$/u.exec(effectivePeer);
      if (versionMatch === null || peerMatch === null) {
        problems.push(`${manifest.name} peer ${peer} has unresolved ranges ${effectivePeer} / ${installed}`);
        continue;
      }
      if (!satisfies(versionMatch[1]!, effectivePeer)) {
        problems.push(`${manifest.name} peer ${peer} ${installed} misses ${effectivePeer}`);
        continue;
      }
      if (compareVersion(rangeUpper(installed), rangeUpper(effectivePeer)) > 0)
        problems.push(`${manifest.name} peer ${peer} ${installed} exceeds ${effectivePeer}`);
    }
  return problems;
}

test("published peer ranges resolve against the production scaffold and reject incompatible versions", (): void => {
  const production: IManifest = readJson(path.join(PACKAGE_ROOT, "scaffold/production/package.json"));
  const declared: Record<string, string> = {
    ...production.dependencies,
    ...production.devDependencies,
  };
  const repository: {
    catalogs: Record<string, Record<string, string>>;
  } = parse(fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8"));
  const published: IManifest[] = publishedManifests();
  const cliVersion: string = readJson<IManifest>(path.join(PACKAGE_ROOT, "package.json")).version!;
  const versions: Map<string, string> = new Map(
    published.map((manifest) => [manifest.name, manifest.version!]),
  );
  assert.deepEqual(peerProblems(published, declared, repository.catalogs, versions, cliVersion), []);
  // Optional absence is allowed; a required missing peer and an incompatible installed version are not.
  const optionalAbsent: IManifest[] = [{
    name: "fake", peerDependencies: { "optional-peer": "^1.0.0" },
    peerDependenciesMeta: { "optional-peer": { optional: true } },
  }];
  assert.deepEqual(peerProblems(optionalAbsent, {}, repository.catalogs, versions, cliVersion), []);
  const requiredAbsent: IManifest[] = [{ name: "fake", peerDependencies: { "required-peer": "^1.0.0" } }];
  assert.deepEqual(peerProblems(requiredAbsent, {}, repository.catalogs, versions, cliVersion), [
    "fake requires peer required-peer",
  ]);
  const incompatible: IManifest[] = [{ name: "fake", peerDependencies: { "three": "^0.187.0" } }];
  assert.deepEqual(
    peerProblems(incompatible, { three: "0.186.0" }, repository.catalogs, versions, cliVersion),
    ["fake peer three 0.186.0 misses ^0.187.0"],
  );
  const exactPeer: IManifest[] = [{ name: "fake", peerDependencies: { x: "1.0.0" } }];
  assert.deepEqual(peerProblems(exactPeer, { x: "^1.0.0" }, repository.catalogs, versions, cliVersion), [
    "fake peer x ^1.0.0 exceeds 1.0.0",
  ]);
  const optionalPresent: IManifest[] = [{
    name: "fake", peerDependencies: { x: "1.0.0" }, peerDependenciesMeta: { x: { optional: true } },
  }];
  assert.deepEqual(
    peerProblems(optionalPresent, { x: "^1.0.0" }, repository.catalogs, versions, cliVersion),
    ["fake peer x ^1.0.0 exceeds 1.0.0"],
  );
  const patchPeer: IManifest[] = [{ name: "fake", peerDependencies: { x: "0.0.1" } }];
  assert.deepEqual(peerProblems(patchPeer, { x: "^0.0.1" }, repository.catalogs, versions, cliVersion), []);
  assert.equal(satisfies("0.187.0", "^0.187.0"), true);
  assert.equal(satisfies("0.188.0", "^0.187.0"), false);
  assert.equal(satisfies("19.2.0", "^19.2.0"), true);
  assert.equal(satisfies("18.9.0", "^19.2.0"), false);
});
