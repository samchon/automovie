import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { createFileSystem } from "typescript/fs";
import { API, SymbolFlags, type Symbol } from "typescript/sync";
import { test } from "vitest";

import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { placeConsumers, placeLedger, placeSources } from "./placeLedger.ts";
import { commonArchetypeCalls } from "./testSupport/commonArchetypeCalls.ts";
import { initialCommonCalls } from "./testSupport/initialCommonCalls.ts";
import { mountAndShirtCalls } from "./testSupport/mountAndShirtCalls.ts";
import { standaloneArchetypeCalls } from "./testSupport/standaloneArchetypeCalls.ts";

interface IIdentity {
  module: string;
  exportName: string;
  method: string | null;
}

interface ICall extends IIdentity {
  variants: string[];
}

interface ICurrentCalls {
  missingModules: { module: string; exportName: string; methods: (string | null)[] }[];
  corrections: (IIdentity & { current: IIdentity; target: string })[];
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

function currentCalls(): ICurrentCalls {
  return JSON.parse(fs.readFileSync(path.join(records, "replacement/currentCalls.json"), "utf8"));
}

function compareNullableNames(a: string | null, b: string | null): number {
  const left = a ?? "null";
  const right = b ?? "null";
  return left < right ? -1 : left > right ? 1 : 0;
}

function nameOf(call: IIdentity): string {
  return call.exportName + (call.method === null ? "" : "." + call.method);
}

function key(call: IIdentity): string {
  return call.module + "#" + nameOf(call);
}

/** Historical subjects and the declarations that now implement each particular operation. */
const providers: readonly [string, string, string][] = [
  ["templates/animals/Equid.equid", "AC34:Equid.equid", "templates/animals/Equid.part"],
  ["templates/animals/PackLoad.prepare", "AC34:PackLoad.prepare", "templates/animals/PackLoad.part"],
  ["templates/props/CookingPot.createLid", "AC36:CookingPot.createLid", "templates/props/CookingPot.lid"],
  ["templates/props/TabletopSocialProps.createDeckOfCards", "AC36:TabletopSocialProps.createDeckOfCards",
    "templates/props/TabletopSocialProps.deckOfCards"],
  ["templates/vehicles/WheelService.createFastener", "AC31:WheelFastener", "templates/vehicles/WheelService.partFastener"],
  ["templates/vehicles/WheelService.createHub", "AC31:WheelHub", "templates/vehicles/WheelService.partHub"],
  ["templates/vehicles/WheelService.createJack", "AC31:ServiceJack", "templates/vehicles/WheelService.partJack"],
  ["templates/vehicles/WheelService.createWheel", "AC31:ServiceWheel", "templates/vehicles/WheelService.partWheel"],
  ["templates/vehicles/WheelService.createWrench", "AC31:LugWrench", "templates/vehicles/WheelService.partWrench"],
  ["templates/vehicles/RailCarriage.createPlatform", "AC31:RailPlatform", "templates/vehicles/RailCarriage.partPlatform"],
  ["templates/architecture/Mirror.sides", "AC12:Mirror.sides", "primitives/assembly/LocalFrame.mirrorSides"],
  ["templates/architecture/HandrailBar.bent", "AC12:Bar.bent", "primitives/shapes/Bar.bent"],
  ["templates/architecture/HandrailBar.between", "AC12:Bar.between", "primitives/shapes/Bar.between"],
  ["templates/architecture/HandrailBar.straight", "AC12:Bar.straight", "primitives/shapes/Bar.straight"],
  ["templates/props/RopeLine.flat", "AC12:Cord.flat", "primitives/media/Cord.flat"],
  ["templates/props/RopeLine.round", "AC12:Cord.round", "primitives/media/Cord.round"],
];

function address(operation: string): string {
  const name = "AutoMovieArchetype" + path.posix.basename(operation);
  return path.posix.dirname(operation) + "/" + name.split(".")[0] + ".ts#" + name;
}

const replacementsByCall = new Map(providers.map(([former, target, current]) =>
  [address(former), { target, current: address(current) }] as const));

function providerOf(row: IEntry): string | undefined {
  const replacement = replacementsByCall.get(key(row));
  return replacement && replacement.target === row.target ? replacement.current : undefined;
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
          // A namespace can provide both a vocabulary and distinct callable members.
          if (names.length === 0 || (member === "archetypes" && /^(primitives|templates)\//u.test(file)))
            names.push(symbol.name);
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
  corrections: ICurrentCalls["corrections"],
): string[] {
  const errors: string[] = [];
  const byCall = new Map<string, IEntry>();
  const claims = new Map<string, IEntry[]>();
  const historical = new Set(baseline.map(key));
  const replacements = new Map(corrections.map((row) => [key(row), row]));
  if (replacements.size !== corrections.length) errors.push("Repeated correction");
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
    if (row.package === "archetypes" && !historical.has(id) && !names.get(id)?.includes("archetypes")) {
      const correction = replacements.get(id);
      if (!correction || correction.target !== row.target || key(correction.current) !== providerOf(row) ||
          !names.get(key(correction.current))?.includes("archetypes"))
        errors.push(id + ": missing current public declaration");
    }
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
    for (const prior of group) {
      if (nameOf(prior) !== "AutoMovieArchetypeEnvironmentRide.coasterCar") continue;
      for (const variant of prior.variants)
        if (!group.some((row) => nameOf(row) === "AutoMovieArchetypeCoasterCar.part" &&
            names.get(key(row))?.includes("archetypes") && row.variants.includes(variant)))
          errors.push(target + ": missing current variant " + variant);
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
  const { calls, commit } = read<{ calls: ICall[]; commit: string }>("Baseline");
  assert.equal(commit, "b889fb0634907c8bdd89702b0487e532a4f14909");
  const entries = read<IEntry[]>("Inventory");
  const destinations = read<IDestination[]>("Destinations");
  const names = published();
  const owners = new Map(placeLedger.map((row) => [row.key, row.owner]));
  assert.equal(calls.length, 519);
  assert.equal(new Set(calls.map(key)).size, 519);
  assert.equal(new Set(calls.map((row) => row.module)).size, 482);
  const { corrections } = currentCalls();
  const check = (rows: IEntry[]) => compare(calls, rows, destinations, names, owners, corrections);
  const actual = check(entries);
  const hub = corrections.find((row) => row.method === "createHub")!;
  const wheelProvider = corrections.find((row) => row.method === "createWheel")!;
  assert.ok(hub && wheelProvider);
  assert.deepEqual(names.get(key(wheelProvider.current)), ["archetypes"]);
  const otherHub = entries.find((row) => nameOf(row) === "AutoMovieArchetypeWheelHub.part")!;
  assert.equal(hub.target, "AC31:WheelHub");
  assert.equal(otherHub.target, hub.target);
  const fault = key(hub) + ": missing current public declaration";
  assert.ok(!actual.includes(fault));
  for (const current of [wheelProvider.current, otherHub]) {
    assert.deepEqual(names.get(key(current)), ["archetypes"]);
    const swapped = corrections.map((row) => row === hub ? { ...row, current } : row);
    assert.ok(compare(calls, entries, destinations, names, owners, swapped).includes(fault), key(current));
  }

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
  const predecessor = "AutoMovieArchetypeEnvironmentRide.coasterCar";
  const original = calls.find((item) => nameOf(item) === predecessor);
  assert.ok(original);
  assert.equal(original.module, "environments/AutoMovieArchetypeEnvironmentRide.ts");
  assert.deepEqual(original.variants, ["default"]);
  const vehicle = entries.find((item) => key(item) === key(original));
  assert.ok(vehicle);
  assert.equal(vehicle.package, "archetypes");
  assert.equal(vehicle.target, "AC39:CoasterCar.part");
  assert.equal(vehicle.target, factory.target);
  assert.ok(check(entries.map((row) => row === factory
    ? { ...row, variants: row.variants.filter((variant) => variant !== "default") } : row))
    .includes("AC39:CoasterCar.part: missing current variant default"));
  const wrong = { ...factory, method: "other" };
  assert.ok(check([...entries, wrong]).includes(key(wrong) + ": missing current public declaration"));
  assert.ok(![...names.keys()].some((id) => id.endsWith("#" + predecessor)));
  assert.ok(check(entries.filter((item) => item !== vehicle)).includes("Missing " + key(original)));
  assert.ok(check(entries.map((item) => item === vehicle ? { ...item, package: "environments" } : item))
    .includes(key(original) + ": archetypes vs environments"));
  assert.ok(check(entries.map((item) => item === vehicle ? { ...item, variants: [] } : item))
    .includes(key(original) + ": missing default"));
  const later = entries.find((item) => nameOf(item) === "AutoMovieArchetypeCoasterCar.create");
  assert.ok(later);
  assert.equal(later.classification, "retired");
  assert.equal(later.target, null);
  assert.deepEqual(later.variants, ["default", "restraint=true"]);
  assert.equal(names.has(key(factory)), true);
  assert.deepEqual(names.get(key(factory)), ["archetypes"]);
  names.delete(key(factory));
  assert.ok(check(entries).includes(factory.target + ": published by neither package"));
  names.set(key(factory), ["archetypes"]);
  names.set("templates/car.ts#" + nameOf(factory), ["environments"]);
  assert.ok(check(entries).includes(factory.target + ": published by archetypes, environments"));
  assert.deepEqual(actual, []);
});

test("the 43 omitted modules and 16 changed calls reconcile separately with public definitions", () => {
  const entries = read<IEntry[]>("Inventory");
  const { calls } = read<{ calls: ICall[] }>("Baseline");
  const { corrections, missingModules } = currentCalls();
  const names = published();
  const original = new Set(calls.map(key));
  const recorded = new Set(entries.map((entry) => entry.module));
  const active = entries.filter((entry) => entry.package === "archetypes" && entry.target !== null);
  const current = active.filter((entry) => !original.has(key(entry)));
  assert.equal(entries.length, 1624);
  assert.equal(new Set(entries.map(key)).size, entries.length);
  assert.equal(current.length, 631);
  assert.equal(active.length - current.length, 497);
  assert.equal(new Set(active.map((entry) => entry.target)).size, 603);

  const missing = current.filter((entry) => !names.get(key(entry))?.includes("archetypes"));
  assert.equal(missing.length, 16);
  assert.deepEqual(missing.map(key).sort(), [...replacementsByCall.keys()].sort());
  assert.deepEqual(corrections.map(key).sort(), missing.map(key).sort());
  const byKey = new Map(missing.map((entry) => [key(entry), entry]));
  for (const correction of corrections) {
    const prior = byKey.get(key(correction))!;
    assert.equal(correction.target, prior.target, key(prior));
    assert.equal(key(correction.current), providerOf(prior), key(prior));
    assert.deepEqual(names.get(key(correction.current)), ["archetypes"], key(prior));
  }

  const methods = new Map<string, string[]>();
  for (const [id, members] of names) {
    if (!members.includes("archetypes") || !/^(templates|primitives)\//u.test(id)) continue;
    const separator = id.indexOf(".", id.indexOf("#"));
    if (separator < 0) continue;
    const owner = id.slice(0, separator);
    const list = methods.get(owner) ?? [];
    list.push(id.slice(separator + 1));
    methods.set(owner, list);
  }
  const publicFiles = ["primitives", "templates"].flatMap((folder) =>
    fs.readdirSync(path.join(home, "src", folder), { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts") && !file.endsWith(".test.ts") && path.basename(file) !== "index.ts")
      .map((file) => folder + "/" + file.replaceAll("\\", "/")));
  const additions = new Set(commonArchetypeCalls.map((call) => call.module));
  assert.equal(new Set(initialCommonCalls.map((call) => call.module)).size, 16);
  assert.equal(new Set(initialCommonCalls.map((call) => call.owner)).size, 19);
  const later = new Set(mountAndShirtCalls.map((call) => call.module));
  assert.equal(later.size, 4);
  assert.equal(new Set(mountAndShirtCalls.map((call) => call.owner)).size, 9);
  assert.equal(additions.size, 20);
  assert.equal(commonArchetypeCalls.length, 28);
  const standalone = new Set<string>(standaloneArchetypeCalls.map((call) => call.module));
  assert.equal(standalone.size, 2);
  assert.equal(new Set(standaloneArchetypeCalls.map((call) => call.owner)).size, 2);
  const allAdditions = new Set<string>([...additions, ...standalone]);
  assert.equal(allAdditions.size, 22);
  assert.equal(publicFiles.filter((file) => !later.has(file) && !standalone.has(file)).length, 574);
  assert.equal(publicFiles.filter((file) => !standalone.has(file)).length, 578);
  assert.equal(publicFiles.length, 580);
  assert.deepEqual(publicFiles.filter((file) => allAdditions.has(file)).sort(), [...allAdditions].sort());
  for (const { module, exportName, owner, original } of commonArchetypeCalls) {
    assert.ok(!recorded.has(module), module);
    assert.deepEqual(names.get(module + "#" + exportName), ["archetypes"], module);
    assert.deepEqual(names.get(owner), ["archetypes"], owner);
    assert.deepEqual(names.get(original), ["archetypes"], original);
  }
  for (const { module, exportName, owner } of standaloneArchetypeCalls) {
    assert.ok(!recorded.has(module), module);
    assert.deepEqual(names.get(module + "#" + exportName), ["archetypes"], module);
    assert.deepEqual(names.get(owner), ["archetypes"], owner);
  }
  const addedNames = [...names.keys()].filter((id) => allAdditions.has(id.split("#")[0]!));
  const expectedNames = new Set([
    ...commonArchetypeCalls.flatMap(({ module, exportName, owner }) => [module + "#" + exportName, owner]),
    ...standaloneArchetypeCalls.flatMap(({ module, exportName, owner }) => [module + "#" + exportName, owner]),
  ]);
  assert.deepEqual(addedNames.sort(), [...expectedNames].sort());
  const modules = publicFiles.filter((file) => !allAdditions.has(file));
  assert.equal(modules.length, 558);
  const absent = modules.filter((file) => !recorded.has(file));
  assert.equal(absent.length, 43);
  assert.deepEqual(missingModules.map((entry) => entry.module).sort(), absent.sort());
  for (const entry of missingModules) {
    const id = entry.module + "#" + entry.exportName;
    assert.deepEqual(names.get(id), ["archetypes"], id);
    const publishedMethods = methods.get(id);
    assert.deepEqual([...entry.methods].sort(compareNullableNames), publishedMethods?.sort() ?? [null], id);
  }
  const types = missingModules.filter((entry) => entry.methods.includes(null));
  assert.deepEqual(types.map((entry) => entry.exportName).sort(), ["IAutoMovieArchetypeMounted", "IRotorMember"]);
  assert.equal(missingModules.length - types.length, 41);

  const namespaces = current.filter((row) => row.method === null);
  const callable = namespaces.filter((row) => methods.has(key(row)));
  assert.deepEqual(callable.map(nameOf).sort(), ["Body", "Ears", "Equipment", "Lead"]
    .map((name) => "AutoMovieArchetypeQuadruped" + name));
  for (const row of callable) assert.deepEqual(names.get(key({ ...row, method: "part" })), ["archetypes"]);
  assert.deepEqual(namespaces.filter((row) => !methods.has(key(row))).map((row) => row.target).sort(compareNullableNames), [
    "AC12:IAutoMovieArchetypeSolid", "AC12:SoundAbsorption", "AC12:Units", "AC36:UmbrellaRunner",
  ]);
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
