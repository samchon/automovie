import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { createFileSystem } from "typescript/fs";
import { API, SymbolFlags, type Symbol } from "typescript/sync";
import { test } from "vitest";

import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { placeConsumers, placeLedger, placeSources } from "./placeLedger.ts";

interface ICall {
  module: string;
  exportName: string;
  method: string | null;
  variants: string[];
}

interface IEntry extends ICall {
  package: string;
  target: string | null;
  reason: string;
  classification: string;
  uses: Record<string, string[]>;
  contactNames: string[];
  controlNames: string[];
}

interface IDestination {
  target: string;
  variants: string[];
  uses: string[];
  variantObligations?: Record<string, { contacts?: string[]; controls?: string[] }>;
}

const root = findWorkspaceRoot(process.cwd());
const home = path.join(root, "packages/archetypes");
const records = path.join(home, "src/executable/cases/internal");

function read<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(records, "archetype" + name + ".json"), "utf8"));
}

function nameOf(call: ICall): string {
  return call.exportName + (call.method === null ? "" : "." + call.method);
}

function key(call: ICall): string {
  return call.module + "#" + nameOf(call);
}

/** Bind only public sources. A file on disk need not be exported by the root. */
function published(): Map<string, string[]> {
  const files = new Map<string, string>();
  const folder = root.replaceAll("\\", "/") + "/packages/";
  const config = folder + "tsconfig.json";
  const members = ["archetypes", "environments"];
  for (const member of members) {
    const src = folder + member + "/src/";
    for (const file of fs.readdirSync(src, { recursive: true, encoding: "utf8" })) {
      if (!file.endsWith(".ts") || file.endsWith(".test.ts") ||
        /^(?:internal|executable|models\/garment)\//u.test(file.replaceAll("\\", "/"))) continue;
      files.set(src + file.replaceAll("\\", "/"), fs.readFileSync(src + file, "utf8"));
    }
  }
  files.set(config, JSON.stringify({
    compilerOptions: { noLib: true, noResolve: true, module: "commonjs", types: ["*"] },
    files: [...files.keys()],
  }));
  const api = new API({ cwd: root });
  try {
    const snapshot = api.createSnapshot({
      openProjects: [config], fileSystem: createFileSystem([...files]),
    });
    try {
      const project = snapshot.getConfiguredProject(config);
      assert.ok(project);
      const checker = project.checker;
      const result = new Map<string, string[]>();
      for (const member of members) {
        const src = folder + member + "/src/";
        const entry = project.program.getSourceFile(src + "index.ts");
        assert.ok(entry);
        const barrel = checker.getSymbolAtLocation(entry);
        assert.ok(barrel);
        for (const symbol of checker.getExportsOfModule(barrel)) {
          const target: Symbol = symbol.flags & SymbolFlags.Alias
            ? checker.getAliasedSymbol(symbol) : symbol;
          const declaration = target.declarations[0];
          if (!declaration) continue;
          // The compiler's canonical path folds case on Windows.
          const source = project.program.getSourceFile(declaration.path);
          assert.ok(source, declaration.path);
          const file = path.relative(src, source.fileName).replaceAll("\\", "/");
          const names: string[] = [];
          if (target.flags & SymbolFlags.Module)
            for (const child of checker.getExportsOfModule(target))
              if ((child.flags & SymbolFlags.Function) !== 0 ||
                ((child.flags & SymbolFlags.Variable) !== 0 &&
                  checker.getTypeOfSymbol(child).getCallSignatures().length > 0))
                names.push(symbol.name + "." + child.name);
          if (names.length === 0) names.push(symbol.name);
          for (const name of names) {
            const id = file + "#" + name;
            result.set(id, [...(result.get(id) ?? []), member]);
          }
        }
      }
      return result;
    } finally {
      snapshot.dispose();
    }
  } finally {
    api.close();
  }
}

function compare(
  baseline: ICall[], entries: IEntry[], destinations: IDestination[],
  names: Map<string, string[]>, owners: Map<string, string>,
): string[] {
  const errors: string[] = [];
  const byCall = new Map<string, IEntry>();
  const claims = new Map<string, IEntry[]>();
  for (const row of entries) {
    const id = key(row);
    const prior = byCall.get(id);
    if (prior) errors.push(`${id}: ${prior.target} and ${row.target}`);
    byCall.set(id, row);
    const mark = owners.get(nameOf(row));
    const owner = mark && mark !== "delete" ? mark :
      row.module.startsWith("environments/") ? "environments" : "archetypes";
    if (row.package !== owner) errors.push(`${id}: ${owner} vs ${row.package}`);
    if (!row.reason.trim()) errors.push(id + ": missing reason");
    if (row.target === null) {
      if (row.classification !== "retired") errors.push(id + ": unexplained removal");
      continue;
    }
    if (row.classification === "retired") errors.push(id + ": retired with a target");
    const group = claims.get(row.target) ?? [];
    group.push(row);
    claims.set(row.target, group);
  }
  for (const call of baseline) {
    const row = byCall.get(key(call));
    if (!row) errors.push("Missing " + key(call));
    else for (const variant of call.variants)
      if (!row.variants.includes(variant)) errors.push(key(call) + ": missing " + variant);
  }
  const providersByName = new Map<string, Set<string>>();
  for (const [id, members] of names) {
    const name = id.slice(id.indexOf("#") + 1);
    const providers = providersByName.get(name) ?? new Set<string>();
    for (const member of members) providers.add(member);
    providersByName.set(name, providers);
    if (/^(?:environments|models)\//u.test(id) && !byCall.has(id))
      errors.push("Unrecorded " + id);
  }
  const planned = new Set<string>();
  for (const destination of destinations) {
    const { target } = destination;
    if (planned.has(target)) errors.push("Duplicate " + target);
    planned.add(target);
    const group = claims.get(target);
    if (!group) {
      errors.push("Unclaimed " + target);
      continue;
    }
    const providers = new Set(group.flatMap((row) =>
      row.package === "environments" ? [...(providersByName.get(target) ?? [])] :
      names.has(key(row)) ? [...providersByName.get(nameOf(row))!] : []));
    if (providers.size !== 1)
      errors.push(target + ": published by " + ([...providers].join(", ") || "neither package"));
    for (const row of group) {
      const origin = row.package;
      if (!providers.has(origin)) errors.push(target + ": absent from " + origin);
    }
    function equalSets(kind: string, expected: string[], actual: string[]): void {
      for (const name of new Set(expected))
        if (!actual.includes(name)) errors.push(`${target}: missing ${kind} ${name}`);
      for (const name of actual)
        if (!expected.includes(name)) errors.push(`${target}: unclaimed ${kind} ${name}`);
    }
    equalSets("variant", group.flatMap((row) => row.variants), destination.variants);
    equalSets("use", group.flatMap((row) => Object.keys(row.uses)), destination.uses);
    for (const [variant, obligation] of Object.entries(destination.variantObligations ?? {})) {
      const matching = group.filter((row) => row.variants.includes(variant));
      for (const role of ["contacts", "controls"] as const)
        for (const name of obligation[role] ?? [])
          if (!matching.some((row) => (role === "contacts" ? row.contactNames : row.controlNames).includes(name)))
            errors.push(`${target}: missing ${variant} ${role} ${name}`);
    }
  }
  for (const target of claims.keys())
    if (!planned.has(target)) errors.push("Missing destination " + target);
  return errors;
}

test("gives each former call one outcome in one package", () => {
  const { calls } = read<{ calls: ICall[] }>("Baseline");
  const entries = read<IEntry[]>("Inventory");
  const destinations = read<IDestination[]>("Destinations");
  const names = published();
  const owners = new Map(placeLedger.map((row) => [row.key, row.owner]));
  assert.equal(calls.length, 518);
  assert.equal(new Set(calls.map(key)).size, 518);
  assert.equal(new Set(calls.map((row) => row.module)).size, 482);
  const check = (rows: IEntry[]) => compare(calls, rows, destinations, names, owners);
  assert.deepEqual(check(entries), []);

  const wheel = calls.filter((row) => row.exportName === "AutoMovieArchetypeWheelService");
  assert.equal(wheel.length, 5);
  const removed = check(entries.filter((row) => row.module !== wheel[0]!.module));
  for (const call of wheel) assert.ok(removed.includes("Missing " + key(call)));
  const one = entries.find((row) => key(row) === key(wheel[0]!))!;
  assert.ok(check(entries.filter((row) => row !== one)).includes("Missing " + key(one)));
  assert.ok(check(entries.map((row) => row === one ? { ...one, variants: [] } : row))
    .includes(key(one) + ": missing " + wheel[0]!.variants[0]));
  assert.ok(check([...entries, { ...one, target: "second" }])
    .includes(`${key(one)}: ${one.target} and second`));
  const track = entries.find((row) => row.method === "trackedRide")!;
  const other = track.package === "environments" ? "archetypes" : "environments";
  assert.ok(check(entries.map((item) => item === track ? { ...track, package: other } : item))
    .includes(`${key(track)}: ${track.package} vs ${other}`));
  const retired = entries.find((row) => row.target === null)!;
  assert.ok(check(entries.map((row) => row === retired ? { ...row, reason: "" } : row))
    .includes(key(retired) + ": missing reason"));
  // The vehicle's published factory resolves its replacement target.
  const factory = entries.find((row) => nameOf(row) === "AutoMovieArchetypeCoasterCar.part")!;
  assert.ok(factory);
  assert.equal(names.has(key(factory)), true);
  assert.deepEqual(names.get(key(factory)), ["archetypes"]);
  names.delete(key(factory));
  assert.ok(check(entries).includes(factory.target + ": published by neither package"));
  names.set(key(factory), ["archetypes"]);
  names.set("templates/car.ts#" + nameOf(factory), ["environments"]);
  assert.ok(check(entries).includes(factory.target + ": published by archetypes, environments"));
});

test("the place ledger covers every call, source, statement and consumer once", () => {
  const entries = read<IEntry[]>("Inventory").filter((row) =>
    row.module.startsWith("environments/") || row.exportName === "AutoMovieArchetypeCoasterCar");
  assert.deepEqual(placeLedger.map((row) => row.key).sort(), entries.map(nameOf).sort());
  for (const row of entries) {
    const item = placeLedger.find((entry) => entry.key === nameOf(row));
    assert.ok(item);
    assert.equal(row.target, item.target, nameOf(row));
    if (item.owner === "delete") {
      assert.equal(row.classification, "retired");
      assert.match(row.reason, /replacements\.test\.ts/u);
    }
  }

  const files = (base: string) => fs.existsSync(base) ?
    fs.readdirSync(base, { recursive: true, encoding: "utf8" })
      .filter((name) => fs.statSync(path.join(base, name)).isFile())
      .map((name) => name.replaceAll("\\", "/")) : [];
  for (const folder of ["src/environments", "src/internal/environment-declaration",
    "src/internal/space-templates", "src/internal/room-furnishing"])
    assert.deepEqual(files(path.join(home, folder)), [], folder);
  const moved = path.join(root, "packages/environments/src");
  const sources = new Set(files(moved));
  assert.equal(new Set(placeSources).size, placeSources.length);
  for (const file of placeSources) assert.ok(sources.has(file), file);
  for (const file of sources)
    if (/^(?:executable|templates\/(?:layout|structure|ride))\//u.test(file))
      assert.ok(placeSources.includes(file), file);
  const staged = path.join(root, "packages/motions/src/executable/cases/staged");
  const users = files(staged).filter((file) => file.endsWith(".ts") &&
    /from ["']@automovie\/environments["']/u.test(fs.readFileSync(path.join(staged, file), "utf8")));
  assert.deepEqual(users.sort(), placeConsumers);
});
