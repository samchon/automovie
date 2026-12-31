import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "vitest";
import { parse } from "yaml";

import { AutoMovieCliScaffold } from "../../scaffold/AutoMovieCliScaffold";
import { PACKAGE_ROOT } from "../PACKAGE_ROOT";

interface IManifest {
  name: string;
  private?: boolean;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

const root: string = path.resolve(PACKAGE_ROOT, "../..");
const readJson = <Value>(file: string): Value =>
  JSON.parse(fs.readFileSync(file, "utf8")) as Value;

test("generated catalogs match the published packages and repository ranges", (): void => {
  const generated: {
    automovie: string[];
    catalogs: { default: Record<string, string> };
    allowBuilds: Record<string, boolean>;
  } = readJson(path.join(PACKAGE_ROOT, "generated/pnpm-workspace.json"));
  const published: IManifest[] = fs
    .readdirSync(path.join(root, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, "packages", entry.name, "package.json"))
    .filter((file) => fs.existsSync(file))
    .map((file) => readJson<IManifest>(file))
    .filter((manifest) => manifest.private !== true);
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
  for (const name of [...needed].sort())
    defaults[name] = [...new Set(
      Object.values(repository.catalogs).flatMap((catalog) =>
        catalog[name] === undefined ? [] : [catalog[name]!],
      ),
    )][0]!;
  assert.deepEqual(generated.catalogs.default, defaults);
  const offered: Set<string> = new Set([...names, ...needed]);
  assert.deepEqual(
    generated.allowBuilds,
    Object.fromEntries(
      Object.entries(repository.allowBuilds).filter(([name]) => offered.has(name)),
    ),
  );
});

test("generated scaffold lists every shipped file once and its sources exist", (): void => {
  const layers: Record<string, { source: string; target: string }[]> = readJson(
    path.join(PACKAGE_ROOT, "generated/scaffold.json"),
  );
  assert.deepEqual(Object.keys(layers).sort(), ["instructions", "production", "workspace"]);
  for (const [layer, entries] of Object.entries(layers)) {
    const targets: string[] = entries.map(({ target }) => target);
    assert.equal(new Set(targets).size, targets.length, `${layer} targets are unique`);
    for (const { source } of entries)
      assert.ok(fs.existsSync(path.join(PACKAGE_ROOT, source)), source);
  }
  const instructions: string[] = layers.instructions!.map(({ target }) => target);
  const production: string[] = layers.production!.map(({ target }) => target);
  const workspace: string[] = layers.workspace!.map(({ target }) => target);
  const builtProduction: string[] = Object.keys(
    AutoMovieCliScaffold.create({ kind: "production", name: "demo", title: "Demo" }),
  ).sort();
  const builtWorkspace: string[] = Object.keys(
    AutoMovieCliScaffold.create({ kind: "workspace", name: "demo", title: "Demo" }),
  ).sort();
  assert.deepEqual(builtProduction, [...instructions, ...production, "pnpm-workspace.yaml"].sort());
  assert.deepEqual(builtWorkspace, [...instructions, ...workspace, "pnpm-workspace.yaml"].sort());
});

test("published peer ranges resolve through the production scaffold and default catalog", (): void => {
  const generated: {
    catalogs: { default: Record<string, string> };
  } = readJson(path.join(PACKAGE_ROOT, "generated/pnpm-workspace.json"));
  const production: IManifest = readJson(path.join(PACKAGE_ROOT, "scaffold/production/package.json"));
  const declared: Record<string, string> = {
    ...production.dependencies,
    ...production.devDependencies,
  };
  const repository: {
    catalogs: Record<string, Record<string, string>>;
  } = parse(fs.readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8"));
  const published: IManifest[] = fs
    .readdirSync(path.join(root, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, "packages", entry.name, "package.json"))
    .filter((file) => fs.existsSync(file))
    .map((file) => readJson<IManifest>(file))
    .filter((manifest) => manifest.private !== true);
  for (const manifest of published)
    for (const [peer, range] of Object.entries(manifest.peerDependencies ?? {})) {
      if (peer.startsWith("@automovie/")) continue;
      const optional: boolean = manifest.peerDependenciesMeta?.[peer]?.optional === true;
      if (declared[peer] === undefined) {
        assert.ok(optional, `${manifest.name} requires peer ${peer}`);
        continue;
      }
      const expected: string[] = [...new Set(
        Object.values(repository.catalogs).flatMap((catalog) =>
          catalog[peer] === undefined ? [] : [catalog[peer]!],
        ),
      )];
      assert.equal(expected.length, 1, `${peer} has one repository range`);
      assert.equal(generated.catalogs.default[peer], expected[0], `${manifest.name} peer ${peer}`);
      assert.ok(range.length > 0, `${manifest.name} peer ${peer} range`);
    }
});
