import {
  EvidenceChecker,
  EvidenceConfigLoader,
  EvidenceFileGlob,
  type IEvidenceCheckAnalysis,
  type IEvidenceCheckReport,
  type IEvidenceConfig,
  createEvidenceConfigPlan,
} from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { API } from "typescript/sync";
import { onTestFinished, test } from "vitest";

import { assertionNumbers } from "../../assertions/assertionNumbers.ts";
import { nclose } from "../../assertions/nclose.ts";
import { ulps } from "../../assertions/ulps.ts";
import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { predicateAnswers, statementCitationErrors } from "./statementCitationErrors.ts";
import { testCitationErrors } from "./testCitationErrors.ts";

const packages: string[] = [
  "archetypes", "environments", "geometry", "kinematics", "motions", "physics",
];

/** Discover the file the checker selects in each package. */
async function configuration(name: string): Promise<IEvidenceConfig> {
  const home: string = path.join(findWorkspaceRoot(process.cwd()), "packages", name);
  const file: string = await EvidenceConfigLoader.locate(undefined, home);
  assert.equal(file, fs.realpathSync.native(path.join(home, "evidence.config.ts")));
  return (await import(pathToFileURL(file).href)).default;
}

type Selection = Pick<IEvidenceCheckAnalysis["graphInput"]["claims"][number], "inventory" | "unitIds">;

/** Only the address at the declaration site owns the answer, even when a barrel also exposes it. */
function definingAddresses(root: string, { inventory, unitIds }: Selection): Map<string, string> {
  const selected = new Set(unitIds);
  assert.equal(selected.size, unitIds.length);
  const sites = new Map(inventory.units.filter(({ id }) => selected.has(id))
    .map(({ id, sites }) => [id, sites]));
  const definitions = new Map<string, string>();
  for (const { unitId, file, segments } of inventory.addresses) {
    if (!sites.get(unitId)?.some((site) => site.file === file)) continue;
    const address = [path.relative(root, file).replaceAll("\\", "/"), ...segments].join("#");
    assert.ok(!definitions.has(unitId), "Ambiguous definition " + address);
    definitions.set(unitId, address);
  }
  assert.equal(definitions.size, selected.size);
  assert.equal(new Set(definitions.values()).size, selected.size);
  return definitions;
}

function addresses(root: string, selection: Selection): string[] {
  return [...definingAddresses(root, selection).values()].sort();
}

/** The H1 and every answer or review bound to its function belong in the same defining mirror. */
function predicateDefinitions(
  root: string,
  claim: IEvidenceCheckAnalysis["graphInput"]["claims"][number],
  member: "environments" | "engine",
): string[] {
  const definitions = definingAddresses(root, claim);
  const owners = new Map<string, string>();
  const mirrors = new Map<string, string>();
  for (const [id, address] of definitions) {
    const [source, ...segments] = address.split("#");
    const owner = source + "#" + segments.join(".");
    assert.ok(!owners.has(owner), "Ambiguous owner " + owner);
    owners.set(owner, id);
    mirrors.set(id, source!.replace(/^src\//u, "predicate/").replace(/\.ts$/u, ".md"));
  }
  const relative = (file: string): string => path.relative(root, file).replaceAll("\\", "/");
  const supplied = new Set<string>();
  const files = new Set<string>();
  const { inventory } = claim;
  for (const { symbol, name, sites } of inventory.units) {
    if (symbol !== "h1") continue;
    const id = owners.get(name);
    assert.ok(id, "Noncanonical owner " + name);
    for (const { file } of sites) {
      const actual = relative(file);
      assert.equal(actual, mirrors.get(id), "Wrong predicate mirror for " + name + ": " + actual);
      assert.ok(!supplied.has(id), "Duplicate owner " + name);
      supplied.add(id);
      files.add(file);
    }
  }
  for (const { physicalPath } of inventory.sources)
    if (physicalPath.endsWith(".md")) assert.ok(files.has(physicalPath), "Missing H1 in " + physicalPath);
  const bindings = new Map(claim.detachedHostBindings?.map(({ hostId, unitId }) => [hostId, unitId]));
  for (const { hostId, location } of [...inventory.declarations, ...inventory.reviews]) {
    const id = bindings.get(hostId);
    const actual = relative(location.file);
    assert.ok(id && supplied.has(id), "Expected external predicate for statement in " + actual);
    assert.equal(actual, mirrors.get(id), "Wrong statement mirror for " + definitions.get(id));
  }
  assert.deepEqual(inventory.diagnostics.filter(({ code }) => code === "evidence-files-unowned-statement"), []);
  assert.deepEqual(supplied, new Set(claim.unitIds), "Missing predicate owner");
  if (member === "environments") {
    const answered: string[] = [];
    for (const { declaration, place } of predicateAnswers(inventory)) {
      const { hostId, location } = declaration;
      assert.ok(place, "Expected place answer under the API composition H2 with one standalone status in " +
        relative(location.file) + ":" + location.range?.start.line);
      answered.push(bindings.get(hostId)!);
    }
    assert.deepEqual(answered.sort(), [...claim.unitIds].sort(), "Expected one answer per place function");
  }
  return [...definitions.values()].sort();
}

const declarations: Record<string, Record<string, string>> = {
  archetypes: {
    "model declarations and compositions": "models",
    "archetype primitives": "primitives",
    "archetype templates": "templates",
  },
  environments: {
    "environment primitives": "primitives",
    "environment templates": "templates",
  },
  motions: {
    "motion primitives": "primitives",
    "motion templates": "templates",
  },
};

/** Both place builders answer the same clause while keeping separate source and predicate trees. */
function contractPage(member: string, folder: string): string {
  return member === "environments" ? "clauses" : folder;
}

function checkPages(name: string, folders: string[], documents: Map<string, string>): void {
  const pages = new Set(folders.map((folder) => contractPage(name, folder)));
  const unclaimed: string[] = [];
  if (name === "archetypes") {
    unclaimed.push("catalog");
    const criteria = documents.get("catalog");
    assert.ok(criteria && criteria.includes("## Declaration and composition coverage"));
    assert.ok(criteria.includes("## Variation and cost"));
  }
  const headings = name === "environments" ? ["API composition"] :
    declarations[name] ? ["No hidden calculation"] :
    ["Ownership and demand", "Calculation, accuracy and efficiency", "Reuse and preparation"];
  for (const page of pages) {
    const body = documents.get(page);
    assert.ok(body, "Missing page " + page);
    const expected = name === "archetypes" && page === "models"
      ? ["Model compiler boundary", "No hidden calculation", "Feature promise test"]
      : headings;
    assert.deepEqual(Array.from(body.matchAll(/^## (.+)$/gmu), (match) => match[1]), expected, page);
  }
  assert.deepEqual([...documents.keys()].sort(), [...pages, ...unclaimed].sort(), name);
}

interface IScope {
  page: string;
  source: EvidenceFileGlob;
  evidence?: EvidenceFileGlob;
}

function checkDeclarations(sources: string[], scopes: IScope[]): void {
  const primitives = scopes.some(({ page }) => page === "primitives");
  for (const { source, page } of scopes)
    assert.ok(sources.some((file) => file.startsWith(page + "/") &&
      !/(^|\/)index\.ts$/u.test(file) && source.matches(file)),
      "Empty claim " + page);
  for (const file of sources) {
    const selected = scopes.filter(({ source }) => source.matches(file));
    const publicFile = file !== "index.ts" && !/(^|\/)(internal|executable)\//u.test(file) &&
      !/\.test\./u.test(file);
    const page = primitives && file.startsWith("models/core/") ? "primitives" : file.split("/")[0]!;
    assert.deepEqual(selected.map((scope) => scope.page), publicFile ? [page] : [], file);
    if (publicFile) {
      const mirror = "predicate/" + file.replace(/\.[cm]?tsx?$/u, ".md");
      assert.deepEqual(scopes.filter((scope) => scope.evidence?.matches(mirror)).map((scope) => scope.page),
        [page], mirror);
    }
  }
}

test("the contract scopes include each public source once and have live checklist targets", async (): Promise<void> => {
  const root = findWorkspaceRoot(process.cwd());
  for (const member of fs.readdirSync(path.join(root, "packages"))) {
    const home = path.join(root, "packages", member);
    const manifest = path.join(home, "package.json");
    if (!fs.existsSync(manifest)) continue;
    const selected = packages.includes(member);
    assert.equal(fs.existsSync(path.join(home, "evidence.config.ts")), selected, member);
    assert.equal(JSON.parse(fs.readFileSync(manifest, "utf8")).scripts?.evidence,
      selected ? "evidence check" : undefined, member);
  }
  for (const name of packages) {
    const config = await configuration(name);
    const home = path.join(root, "packages", name);
    const sources = fs.readdirSync(path.join(home, "src"), { withFileTypes: true })
      .flatMap((entry): string[] => {
        if (!entry.isDirectory()) return [entry.name];
        if (entry.name === "internal" || entry.name === "executable")
          return [entry.name + "/private.ts"];
        return fs.readdirSync(path.join(home, "src", entry.name), { recursive: true, encoding: "utf8" })
          .map((file) => entry.name + "/" + file.replaceAll("\\", "/"));
      }).filter((file) => /\.[cm]?tsx?$/u.test(file));
    const names = declarations[name];
    const folders = names ? Object.values(names) : ["clauses"];
    const scopes: IScope[] = [];
    const directory = path.join(home, ".agents/skills/contracts");
    const documents = new Map(fs.readdirSync(directory)
      .filter((file) => file.endsWith(".md") && file !== "SKILL.md")
      .map((file) => [file.slice(0, -3), fs.readFileSync(path.join(directory, file), "utf8")]));
    checkPages(name, folders, documents);
    for (const claim of config.claims) {
      const folder = names ? names[claim.name!] : "clauses";
      assert.ok(folder, claim.name);
      assert.notEqual(claim.disabled, true);
      assert.equal(claim.severity ?? config.severity ?? "error", "error");
      assert.equal(claim.type, "typescript");
      assert.equal(claim.symbol, "function");
      assert.equal(claim.root, "src");
      const source = new EvidenceFileGlob(claim.files);
      assert.ok(sources.some((file) => source.matches(file)), claim.name);
      if (name === "environments") {
        assert.deepEqual(claim.files, [folder + "/**/*.ts", "!**/*.test.ts"]);
        assert.deepEqual(claim.evidenceFiles, ["predicate/" + folder + "/**/*.md"]);
      } else if (!names) assert.deepEqual(claim.evidenceFiles, ["predicate/**/*.md"], name);
      scopes.push({ page: folder, source, evidence: claim.evidenceFiles && new EvidenceFileGlob(claim.evidenceFiles) });
      const refs = [claim.reference].flat();
      assert.equal(refs.length, 1);
      const ref = refs[0]!;
      assert.ok(ref.type === "markdown" && ref.symbol === "h2");
      assert.ok(ref.checklist && ref.requireSatisfied && ref.noEvidenceExclude);
      assert.equal(ref.severity ?? "error", "error");
      assert.equal(ref.root ?? ".", ".");
      assert.deepEqual(ref.files, [".agents/skills/contracts/" + contractPage(name, folder) + ".md"]);
    }
    assert.deepEqual(scopes.map(({ page }) => page).sort(), [...folders].sort());
    if (names) {
      const barrel = fs.readFileSync(path.join(home, "src/index.ts"), "utf8");
      assert.deepEqual(barrel.trim().split(/\r?\n/u).sort(),
        folders.map((folder) => 'export * from "./' + folder + '";').sort());
      checkDeclarations(sources, scopes);
      if (name === "environments") {
        const plan = createEvidenceConfigPlan(config, path.join(home, "evidence.config.ts"));
        const { graphInput, graph } = await EvidenceChecker.evaluate(plan);
        assert.equal(graphInput.claims.length, 2);
        // The CLI reports false answers. Config requires every function to answer exactly once.
        assert.deepEqual(graph.diagnostics.filter(({ code }) => code !== "graph-unsatisfied"), []);
        for (const claim of graph.claims) {
          const obligation = claim.obligations[0]!;
          assert.equal(obligation.complete, true);
          assert.equal(obligation.coveredUnitIds.length, 1);
        }
        for (const [index, claim] of graphInput.claims.entries()) {
          const folder = scopes[index]!.page;
          const definitions = predicateDefinitions(home, claim, "environments");
          assert.equal(definitions.length, folder === "templates" ? 21 : 19, folder);
          for (const address of definitions)
            assert.ok(address.startsWith("src/" + folder + "/"), address);
          const selected = new Set(claim.unitIds);
          const paths = claim.inventory.addresses.filter(({ unitId }) => selected.has(unitId));
          assert.equal(paths.length, definitions.length * 2, folder);
          const barrel = paths.filter(({ file }) =>
            path.relative(home, file).replaceAll("\\", "/") === "src/" + folder + "/index.ts");
          assert.deepEqual(barrel.map(({ unitId }) => unitId).sort(), [...selected].sort());
          assert.deepEqual(addresses(home, claim.references[0]!), [
            ".agents/skills/contracts/clauses.md#api-composition",
          ]);
        }
      }
    } else {
      for (const file of sources) {
        const publicFile = !/(^|\/)(internal|executable)\//u.test(file) && !/\.test\./u.test(file);
        assert.equal(scopes.filter(({ source }) => source.matches(file)).length, Number(publicFile), name + "/" + file);
      }
    }
  }
});

/** A reported gap answers a clause, but only Markdown may supply that answer. */
function checkEngineCoverage(home: string, { graphInput, graph }: IEvidenceCheckAnalysis): void {
  const claim = graphInput.claims[0]!;
  const { unitIds } = claim;
  assert.ok(unitIds.length > 0);
  predicateDefinitions(home, claim, "engine");
  assert.deepEqual(graph.diagnostics.filter(({ code }) => code !== "graph-unsatisfied"), []);
  const obligation = graph.claims[0]!.obligations[0]!;
  assert.equal(obligation.complete, true);
  assert.equal(obligation.coveredUnitIds.length, 3);
  assert.equal(obligation.edges.length, unitIds.length * 3);
}

test.each(["geometry", "kinematics", "physics"])("%s answers every selected function in its predicate mirror", async (name) => {
  const home = path.join(findWorkspaceRoot(process.cwd()), "packages", name);
  const plan = createEvidenceConfigPlan(await configuration(name), path.join(home, "evidence.config.ts"));
  checkEngineCoverage(home, await EvidenceChecker.evaluate(plan));
});

test("refuses a claim on a missing page", () => {
  const documents = new Map<string, string>();
  const check = (): void => checkPages("motions", ["primitives", "templates"], documents);
  assert.throws(check, /Missing page primitives/u);
  documents.set("primitives", "## No hidden calculation\n## Extra clause\n");
  assert.throws(check, /primitives/u);
  documents.set("primitives", "## No hidden calculation\n");
  assert.throws(check, /Missing page templates/u);
  documents.set("templates", "## No hidden calculation\n");
  check();
  documents.set("obsolete", "# Unclaimed");
  assert.throws(check);

  const places = (): void => checkPages("environments", ["primitives", "templates"], documents);
  documents.delete("obsolete");
  assert.throws(places, /Missing page clauses/u);
  documents.clear();
  documents.set("clauses", "## No hidden calculation\n");
  assert.throws(places, /clauses/u);
  documents.set("clauses", "## API composition\n## Extra clause\n");
  assert.throws(places, /clauses/u);
  documents.set("clauses", "## API composition\n");
  places();
  documents.set("templates", "# Obsolete");
  assert.throws(places);
});

test("gives the core models one claim in either order", () => {
  for (const order of [["templates", "primitives"], ["primitives", "templates"]]) {
    const pages = ["models", "environments"];
    for (const addition of ["", ...order, "move"]) {
      if (addition === "move") pages.splice(pages.indexOf("environments"), 1);
      else if (addition) pages.push(addition);
      const files = ["models/core/Block.ts", ...pages.map((page) => page + "/Example.ts")];
      const scopes = pages.map((page) => {
        const patterns = [page + "/**/*.ts"];
        if (page === "models" && pages.includes("primitives")) patterns.push("!models/core/**/*.ts");
        if (page === "primitives") patterns.push("models/core/**/*.ts");
        return {
          page, source: new EvidenceFileGlob(patterns),
          evidence: new EvidenceFileGlob(patterns.map((pattern) =>
            pattern.replace(/^(!?)/u, "$1predicate/").replace(/\.ts$/u, ".md"))),
        };
      });
      checkDeclarations(files, scopes);
      assert.throws(() => checkDeclarations(files, [...scopes, scopes[0]!]));
      if (pages.includes("primitives"))
        assert.throws(() => checkDeclarations(files.filter((file) => !file.startsWith("primitives/")), scopes),
          /Empty claim primitives/u);
      assert.throws(() => checkDeclarations(files.filter((file) => file.startsWith("models/core/")), scopes),
        /Empty claim/u);
      assert.throws(() => checkDeclarations([...files, "unknown/Other.ts"], scopes));
      if (addition === "move") checkDeclarations(["primitives/Example.ts", "templates/Example.ts"],
        scopes.filter(({ page }) => page !== "models"));
    }
  }
});

test("Reconcile original evidence cohorts and declaration proof after migration", () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const root = findWorkspaceRoot(process.cwd());
  const stop = "packages/kinematics/src/services/AutoMovieKinematicsLooseStopping.test.ts";
  const cord = "packages/physics/src/services/AutoMoviePhysicsCordMechanics.test.ts";
  const archive = "packages/compiler/src/internal/motion-archive/storedMotion.test.ts";
  const cases = [
    [stop, "stiffen, moverOf, and stop handle loose parts, whole-body simulation, and empty/non-crossing courses across scales"],
    [cord, "distinguishes missing gravity, impossible spans and taut or folded limits"],
    [archive, "it is the same in every row and plays"],
    [archive, "it takes no byte more when a barrier waits longer"],
  ] as const;
  const read = (file: string): string => fs.readFileSync(path.join(root, file), "utf8");
  assert.deepEqual(testCitationErrors(api, cases, read), []);
  // A surviving test in another package cannot cover a retired address.
  const moved = new Map([[stop, read(cord)], [archive, read(archive)]]);
  assert.deepEqual(testCitationErrors(api, cases, (file) => moved.get(file)), [
    "Missing case " + stop + "#" + cases[0][1],
    "Missing test file " + cord,
  ]);
});

test("Trace historical mission and issue claims to independent consumer checks", () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const file = "packages/geometry/src/geometry/surface/AutoMovieGeometryPatchNetwork.test.ts";
  const source = fs.readFileSync(path.join(findWorkspaceRoot(process.cwd()), file), "utf8");
  const title = "a free common seam changes once for two odd panels and fixed odd counts fail";
  const other = "a saddle interpolates its centre and refines beyond two levels";
  const citations = [[file], [file, title], [file, other]] as const;
  // The network and the saddle test still exist after the seam test is skipped.
  const skipped = source.replace('test("' + title, 'test.skip("' + title);
  for (const size of [8, 16]) {
    const requests = Array.from({ length: size }, () => citations).flat();
    for (const text of [source, skipped, source]) {
      let reads = 0;
      const errors = testCitationErrors(api, requests, () => {
        ++reads;
        return text;
      });
      assert.equal(reads, 1);
      assert.deepEqual(errors, text === source ? [] :
        Array.from({ length: size }, () => "Missing case " + file + "#" + title));
    }
  }
  assert.notEqual(source, skipped);
  assert.deepEqual(testCitationErrors(api, [], () => assert.fail("unused file")), []);
});

test("Recover full accuracy controls for least work and tolerance decisions", () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  // A strict orientation sign and a residual bound can change in one edit.
  for (const size of [8, 16]) {
    const original = Array.from({ length: size }, (_, i) =>
      "assert.ok(side" + i + " > 0 && miss" + i + " <= 1e-6);");
    const edited = original.map((line) => line.replace("> 0", ">= 0").replace("1e-6", "1e-3"));
    const left = api.createSourceFile("left.test.ts", original.join("\n"));
    const right = api.createSourceFile("right.test.ts", edited.join("\n"));
    try {
      const patch = original.map((_, i) => "@@ -" + (i + 1) + " +" + (i + 1) + " @@").join("\n");
      const expected = original.flatMap((_, i) => [
        "-" + (i + 1) + " 1e-6", "+" + (i + 1) + " 1e-3",
        "-" + (i + 1) + " >", "+" + (i + 1) + " >=",
      ]);
      assert.deepEqual(assertionNumbers(left.sourceFile, right.sourceFile, patch), expected);
      assert.deepEqual(assertionNumbers(left.sourceFile, left.sourceFile, patch), []);
    } finally {
      left.dispose();
      right.dispose();
    }
  }
});

test("Distinguish direct arithmetic from solved residuals in historical precision tests", () => {
  for (const scale of [1, 2]) {
    const step = scale * Number.EPSILON;
    const rounded = ulps(scale, 1);
    assert.equal(rounded, step);
    assert.equal(nclose(scale + step, scale, 0), false);
    assert.equal(nclose(scale + step, scale, rounded), true);
    assert.equal(nclose(scale + 2 * step, scale, rounded), false);
    // A root bracket can enclose a valid result many representable steps away.
    const width = scale / 1024;
    const residual = (x: number): number => x * x - scale * scale;
    const bound = width * (2 * scale + width);
    assert.equal(nclose(residual(scale + width), 0, rounded), false);
    assert.equal(nclose(residual(scale + width), 0, bound), true);
    assert.equal(nclose(residual(scale + width + step), 0, bound), false);
  }
});

test("refuses a true statement that cites a missing case", async () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const tests = (file: string): string | undefined => file === "src/Block.test.ts" ? 'test("fits", () => {});' : undefined;
  const statement = "## @evidence page.md#ports\n\n`src/Block.test.ts#fits`\n\n- satisfied: true\n";
  assert.deepEqual(await statementCitationErrors(api, statement, tests), []);
  assert.deepEqual(await statementCitationErrors(api, statement.replace("fits", "lost"), tests),
    ["Missing case src/Block.test.ts#lost"]);
  assert.deepEqual(await statementCitationErrors(api, statement, () => undefined), ["Missing test file src/Block.test.ts"]);
  const late = statement.replace("Block.test", "Last.test").replace("`src/", "See `src/");
  assert.deepEqual(await statementCitationErrors(api, statement + late, () => undefined), [
    "Missing test file src/Block.test.ts", "Missing test file src/Last.test.ts",
  ]);
  for (const source of [
    '// test("fits", () => {});',
    'test.skip("fits", () => {});',
    'describe.skip("shape", () => { it("fits", () => {}); });',
    'const sample = `test("fits", () => {});`;',
  ])
    assert.deepEqual(await statementCitationErrors(api, statement, () => source), ["Missing case src/Block.test.ts#fits"]);
});

test("accepts a false statement that names a case as missing", async () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const statement = "## @evidence page.md#ports\n\nMissing `src/Block.test.ts#fits`.\n\n- satisfied: false\n";
  assert.deepEqual(await statementCitationErrors(api, statement, () => undefined), []);
});

test("the checker requires all three answers once on each public function and method", async (): Promise<void> => {
  const dir: string = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "contract-scope-")));
  const file: string = path.join(dir, "evidence.config.json");
  const rules: string = ".agents/skills/contracts/clauses.md";
  const source: string = "src/shapes/edge.ts";
  const predicate: string = "predicate/shapes/edge.md";
  function write(name: string, body: string): void {
    const target: string = path.join(dir, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  function answer(anchor: string, reason: string): string {
    return "## @evidence " + rules + "#" + anchor + "\n\n" + reason + "\n\n- satisfied: true\n\n";
  }
  const owner = answer("ownership-and-demand", "Only the requested edge is read.");
  const cost = answer("calculation-accuracy-and-efficiency", "One read returns the expected length.");
  const reuse = answer("reuse-and-preparation", "Repeated reads reuse the prepared reader with zero rebuilds.");
  const all = owner + cost + reuse;
  const method = "# " + source + "#Reader.read\n\n";
  const edge = "# " + source + "#edge\n\n";
  const complete = method + all + edge + all;
  try {
    write("evidence.config.json", JSON.stringify(await configuration("kinematics")));
    const root: string = findWorkspaceRoot(process.cwd());
    write(rules, fs.readFileSync(path.join(root, "packages/kinematics", rules), "utf8"));
    write(source, "export interface Reader { read(): number; length: number; }\n" +
      "export function edge(reader: Reader): number { return reader.read(); }\n");
    const barrel = "src/shapes/index.ts";
    write(barrel, 'export * from "./edge";\n');
    write(predicate, complete);
    const analysis = await EvidenceChecker.analyze(file);
    const { report, graphInput, graph } = analysis;
    assert.equal(report.exitCode, 0, JSON.stringify(report.diagnostics));
    assert.equal(report.counts.activeClaims, 1);
    checkEngineCoverage(dir, analysis);
    const claim = graphInput.claims[0]!;
    assert.deepEqual(addresses(dir, claim), [source + "#Reader#read", source + "#edge"]);
    assert.deepEqual(addresses(dir, claim.references[0]!), [
      rules + "#calculation-accuracy-and-efficiency",
      rules + "#ownership-and-demand",
      rules + "#reuse-and-preparation",
    ]);
    assert.equal(graph.claims[0]!.obligations[0]!.edges.length, 6);
    const viaBarrel = "predicate/shapes/index.md";
    fs.unlinkSync(path.join(dir, predicate));
    write(viaBarrel, complete.replaceAll(source, barrel));
    const forwarded = await EvidenceChecker.analyze(file);
    assert.equal(forwarded.report.exitCode, 0, JSON.stringify(forwarded.report.diagnostics));
    const forwardedClaim = forwarded.graphInput.claims[0]!;
    assert.deepEqual(forwardedClaim.unitIds, claim.unitIds);
    const aliases = forwardedClaim.inventory.addresses.filter(({ file, unitId }) =>
      path.normalize(file) === path.join(dir, barrel) && claim.unitIds.includes(unitId));
    assert.deepEqual(aliases.map(({ unitId }) => unitId).sort(), [...claim.unitIds].sort());
    assert.throws(() => checkEngineCoverage(dir, forwarded), /Noncanonical owner/u);
    fs.unlinkSync(path.join(dir, viaBarrel));
    for (const [body, issue] of [
      [edge + all, "graph-checklist-missing"],
      [method + owner + cost + edge + all, "graph-checklist-missing"],
      [method + all + edge + cost + reuse, "graph-checklist-missing"],
      [complete + cost, "graph-duplicate-evidence"],
      [complete.replace("true", "false"), "graph-unsatisfied"],
      [method + all + edge + owner + cost + reuse.replace("true", "false"), "graph-unsatisfied"],
      [method + all + edge + all.replace("- satisfied: true", ""), "graph-missing-satisfaction"],
      [method + all + edge + all.replace("true", "maybe"), "graph-malformed-satisfaction"],
      [complete.replace("@evidence ", "@evidenceExclude "), "graph-forbidden-exclusion"],
      [method + all + edge + all.replace("#ownership-and-demand", ""), "graph-checklist-aggregate"],
    ] as const) {
      write(predicate, body);
      const broken: IEvidenceCheckReport = await EvidenceChecker.check(file);
      assert.equal(broken.exitCode, 1, JSON.stringify(broken.diagnostics));
      assert.ok(broken.diagnostics.some((entry) => entry.code === issue), JSON.stringify(broken.diagnostics));
    }
    write(predicate, complete.replace("Reader.read", "Reader.lost"));
    const unknown = await EvidenceChecker.check(file);
    assert.ok(unknown.exitCode > 0);
    assert.ok(unknown.diagnostics.some((entry) => entry.code === "evidence-files-owner"));
    fs.unlinkSync(path.join(dir, predicate));
    const missing = await EvidenceChecker.check(file);
    assert.ok(missing.exitCode > 0);
    assert.ok(missing.diagnostics.some((entry) => entry.code === "evidence-files-empty"));
    write(predicate, complete);
    write(rules, "# Missing clauses\n");
    const empty: IEvidenceCheckReport = await EvidenceChecker.check(file);
    assert.equal(empty.exitCode, 1);
    assert.ok(empty.diagnostics.some((entry) => entry.code === "graph-empty-reference"));
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

test("the catalog keeps both declaration roles and every callback on its own checklist", async (): Promise<void> => {
  for (const member of Object.keys(declarations)) await checkCatalog(member);
});

test.each(["declaration", "review"])("a place %s belongs in its defining predicate", async (kind) => {
  const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "place-owner-")));
  const file = path.join(dir, "evidence.config.json");
  const source = "src/templates/Gate.ts";
  const mirror = "predicate/templates/Gate.md";
  const page = ".agents/skills/contracts/clauses.md";
  const target = page + "#api-composition";
  const reason = "The opening retains its frame.";
  const review = "@evidenceReview " + target + " Checked the opening and frame.";
  const heading = "# " + source + "#Gate.compose\n\n";
  const answer = "## @evidence " + target + "\n\n" + reason + "\n\n- satisfied: true\n";
  function write(name: string, body: string): void {
    const full = path.join(dir, name);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  try {
    const { claims } = await configuration("environments");
    const templates = claims.filter(({ name }) => name === "environment templates");
    write("evidence.config.json", JSON.stringify({ claims: templates }));
    write(page, "# Places\n\n## API composition\n");
    for (const inline of [false, true]) {
      const moveReview = inline && kind === "review";
      const moveAnswer = inline && kind === "declaration";
      const tag = moveReview ? review : "@evidence " + target + " " + reason + " (satisfied: true)";
      write(source, "export namespace Gate {\n" + (inline ? "/** " + tag + " */\n" : "") +
        "export function compose(): void {}\n}\n");
      write(mirror, heading + (moveReview ? "" : "<!-- " + review + " -->\n\n") + (moveAnswer ? "" : answer));
      const { report, graphInput } = await EvidenceChecker.analyze(file);
      assert.equal(report.exitCode, 0, JSON.stringify(report.diagnostics));
      const claim = graphInput.claims[0]!;
      const { declarations, reviews } = claim.inventory;
      const relative = (file: string): string => path.relative(dir, file).replaceAll("\\", "/");
      assert.deepEqual(declarations.map(({ location }) => relative(location.file)), [moveAnswer ? source : mirror]);
      assert.deepEqual(reviews.map(({ location }) => relative(location.file)), [moveReview ? source : mirror]);
      if (inline) assert.throws(() => predicateDefinitions(dir, claim, "environments"), /Expected external predicate/u);
      else assert.deepEqual(predicateDefinitions(dir, claim, "environments"), [source + "#Gate#compose"]);
    }
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

const placeTarget = ".agents/skills/contracts/clauses.md#api-composition";
const placeHeading = "# src/templates/Gate.ts#Gate.compose\n\n";
const placeReview = "<!-- @evidenceReview " + placeTarget + " Checked src/Lost.test.ts#missing. -->\n";
const placeAnswer = "## @evidence " + placeTarget + "\n\nCovered by `src/Gate.test.ts#fits`.\n\n- satisfied: true\n";
const placeComment = "<!-- @evidence " + placeTarget + " Covered by src/Lost.test.ts#missing. (satisfied: true) -->\n";
const mixedReview = "<!-- @evidenceReview " + placeTarget + " Checked the opening.\n\n" +
  placeAnswer.replace("Gate.test.ts#fits", "Lost.test.ts#missing") + "-->\n";
const headingReview = "### @evidenceReview " + placeTarget + "\n\nChecked `src/Lost.test.ts#missing`.\n";
const invalidAnswers = [
  ["mixed review", mixedReview],
  ["comment", placeComment],
  ["nested heading", "#" + placeAnswer],
  ["inline status", placeAnswer.replace("- satisfied: true", "(satisfied: true)")],
  ["missing status", placeAnswer.replace("- satisfied: true", "")],
  ["repeated status", placeAnswer + "- satisfied: false\n"],
  ["trailing prose", placeAnswer + "More detail.\n"],
] as const;

test.each(invalidAnswers)("a place answer cannot use %s", async (kind, body) => {
  const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "place-answer-")));
  try {
    const { claims } = await configuration("environments");
    const config = path.join(dir, "evidence.config.json");
    const mirror = path.join(dir, "predicate/templates/Gate.md");
    const page = ".agents/skills/contracts/clauses.md";
    for (const folder of ["src/templates", "predicate/templates", path.dirname(page)])
      fs.mkdirSync(path.join(dir, folder), { recursive: true });
    fs.writeFileSync(config, JSON.stringify({ claims: claims.filter(({ name }) => name === "environment templates") }));
    fs.writeFileSync(path.join(dir, page), "# Places\n\n## API composition\n");
    fs.writeFileSync(path.join(dir, "src/templates/Gate.ts"), "export namespace Gate { export function compose(): void {} }");
    for (const text of [placeAnswer, placeAnswer.replace("true", "false"), body]) {
      const record = text === mixedReview ? text : text === placeAnswer ? text + headingReview : placeReview + text;
      fs.writeFileSync(mirror, placeHeading + record);
      const { graphInput, report } = await EvidenceChecker.analyze(config);
      const claim = graphInput.claims[0]!;
      assert.equal(claim.inventory.reviews.length, 1);
      assert.equal(claim.inventory.declarations.length, 1);
      if (text === mixedReview) {
        const { declarations, reviews } = claim.inventory;
        assert.equal(declarations[0]!.hostId, reviews[0]!.hostId);
        assert.equal(declarations[0]!.satisfied, true);
      }
      const check = () => predicateDefinitions(dir, claim, "environments");
      if (text === body) {
        if (kind === "comment" || kind === "nested heading") assert.equal(report.exitCode, 0);
        assert.throws(check, /Expected place answer/u);
      } else assert.deepEqual(check(), ["src/templates/Gate.ts#Gate#compose"]);
    }
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

test.each([
  ".agents/skills/contracts/models.md#no-hidden-calculation",
  placeTarget,
  ".agents/skills/contracts/templates.md#no-hidden-calculation",
])("standalone citation lines survive beside prose for %s", async (target) => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const check = (text: string) => statementCitationErrors(api, placeHeading + text,
    (file) => file === "src/Gate.test.ts" ? 'test("fits", () => {});' : undefined);
  const title = "## @evidence " + target + "\n\n";
  const prose = "The opening retains its frame.\n\n";
  const lost = "`src/Lost.test.ts#missing`\n";
  const good = "`src/Gate.test.ts#fits`\n";
  const status = "\n- satisfied: true\n";
  const examples = "<!--\n" + lost + "-->\n\n```md\n" + lost + "```\n\n~~~~\n" + lost + "~~~~\n";
  assert.deepEqual(await check(title + prose + good + examples + status), []);
  assert.deepEqual(await check(title + prose + lost + status.replace("true", "false")), []);
  assert.deepEqual(await check(title + prose + lost + status), ["Missing test file src/Lost.test.ts"]);
  const both = lost + prose + "`src/Gate.test.ts#missing` `src/Gate.test.ts#fits`\n";
  assert.deepEqual(await check((title + both + examples + status).replaceAll("\n", "\r\n")), [
    "Missing test file src/Lost.test.ts", "Missing case src/Gate.test.ts#missing",
  ]);
});

const declarationHeadings = [
  ["##", placeTarget],
  ["###", ".agents/skills/contracts/models.md#no-hidden-calculation"],
  ["####", ".agents/skills/contracts/templates.md#no-hidden-calculation"],
] as const;

test.each(declarationHeadings)("visible citations in %s answers survive adjacent trailing comments", async (level, target) => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const title = placeHeading + level + " @evidence " + target + "\n\n";
  const lost = "Covered by `src/Lost.test.ts#missing`.\n\n";
  const note = "<!-- note -->";
  const hidden = "<!-- Check src/Hidden.test.ts -->";
  const review = "<!-- @evidenceReview " + target + " Checked `src/Hidden.test.ts#review`. -->";
  const check = (body: string) => statementCitationErrors(api, title + body, () => undefined);
  for (const tail of [
    note + "\n" + hidden, note + " " + hidden, note + review, note + " " + review,
    "<!-- first\n--> " + hidden + " " + review,
    "<!-- first\n    -->", "<!-- first\n  \t-->",
  ]) {
    assert.deepEqual(await check(lost + "- satisfied: true\n" + tail), ["Missing test file src/Lost.test.ts"]);
    assert.deepEqual(await check(lost + "- satisfied: false\n" + tail), []);
    assert.deepEqual(await check(tail + " " + lost + "- satisfied: true\n"), ["Missing test file src/Lost.test.ts"]);
  }
});

test.each(declarationHeadings)("visible citations in %s answers stop at four columns of indentation", async (level, target) => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const title = placeHeading + level + " @evidence " + target + "\n\nThe frame stays fixed.\n\n";
  const check = (indent: string) => statementCitationErrors(api,
    title + indent + "`src/Lost.test.ts#missing`\n\n- satisfied: true\n", () => undefined);
  for (const indent of ["", " ", "  ", "   "]) {
    assert.deepEqual(await check(indent), ["Missing test file src/Lost.test.ts"]);
    assert.deepEqual(await check(indent + "\t"), []);
  }
  assert.deepEqual(await check("    "), []);
});

test.each(declarationHeadings)("citation lines keep the original %s boundaries after comments", async (level, target) => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const title = placeHeading + level + " @evidence " + target + "\n\nThe frame stays fixed.\n\n";
  const status = "\n\n- satisfied: true\n";
  const missing = "`src/Lost.test.ts#missing`";
  const check = (body: string) => statementCitationErrors(api, title + body + status, () => undefined);
  for (const prefix of ["<!-- note --> ", "<!-- note\n    --> <!-- next --> "]) {
    for (const text of ["## Details", "~~~", "### @evidenceReview page.md#ports"]) {
      const line = prefix + text;
      assert.deepEqual(await check(missing + "\n\n" + line), ["Missing test file src/Lost.test.ts"]);
      assert.deepEqual(await check(line + "\n\n" + missing), ["Missing test file src/Lost.test.ts"]);
    }
  }
});

test("place citations use the link destination and exact case name", async () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const check = (body: string) => statementCitationErrors(api,
    placeHeading + placeAnswer.replace("Covered by `src/Gate.test.ts#fits`.", body),
    (file) => file === "src/Gate.test.ts" ? 'test("fits", () => {}); test("fits (open)", () => {});' : undefined);
  assert.deepEqual(await check("[the check](src/Gate.test.ts#fits)."), []);
  assert.deepEqual(await check("See [one](src/Gate.test.ts#fits), [two](src/Gate.test.ts#lost)."), [
    "Missing case src/Gate.test.ts#lost",
  ]);
  assert.deepEqual(await check("`src/Gate.test.ts#fits (open)`"), []);
  assert.deepEqual(await check("[the check](src/Gate.test.ts#fits%20(open))."), []);
  assert.deepEqual(await check("[the check](src/Gate.test.ts#lost \"caption\")."), ["Missing case src/Gate.test.ts#lost"]);
});

test("place citations require a complete test extension", async () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const text = placeAnswer.replace("Covered by `src/Gate.test.ts#fits`.",
    "Skip `src/Gate.test.tsx.bak`, [backup](src/Gate.test.ts.old), src/Gate.test.tsx2 and src/Gate.test.ts-more. " +
    "Check src/Real.test.ts. See [other](packages/host/src/Other.test.tsx).");
  assert.deepEqual(await statementCitationErrors(api, placeHeading + text, () => undefined), [
    "Missing test file src/Real.test.ts", "Missing test file packages/host/src/Other.test.tsx",
  ]);
});

test.each(declarationHeadings)("rendered blocks preserve visible citations and sibling %s answers", async (level, target) => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const title = placeHeading + level + " @evidence " + target + "\n\n";
  const status = "\n\n- satisfied: true\n";
  const missing = "Covered by `src/Lost.test.ts#missing`.";
  const sibling = title.replace("Gate.compose", "Gate.open") + missing + status;
  const check = (text: string) => statementCitationErrors(api, text, () => undefined);
  const expected = ["Missing test file src/Lost.test.ts"];
  const hidden = "Example src/Hidden.test.ts";
  for (const block of [
    "<!-- note --> <pre>" + hidden + "</pre>",
    "<!-- note --> <PRE class=\"code\">" + hidden + "\n~~~\n</PRE>",
    "<!-- first --> <!-- next --> <pre>" + hidden + "\n```ts\n</pre>",
  ]) {
    const answer = title + "The frame stays fixed.\n" + block + status;
    assert.deepEqual(await check(answer), []);
    assert.deepEqual(await check(answer.replace("true", "false")), []);
    assert.deepEqual(await check(title + block + "\n" + missing + status), expected);
    assert.deepEqual(await check(answer + sibling), expected);
    const review = "### @evidenceReview " + target + "\n\nChecked the opening.\n" + block + "\n";
    assert.deepEqual(await check(title + "The frame stays fixed." + status + review + sibling), expected);
  }
});

test("place citations report malformed answers and all independent missing tests", async () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const section = (name: string, body: string) => placeHeading.replace("Gate.compose", "Gate." + name) + body;
  const stale = section("open", placeAnswer.replace("Gate.test", "Lost.test"));
  const malformed = section("close", placeAnswer.replace("true", "maybe"));
  const pending = section("pending", placeAnswer.replace("true", "false"));
  const other = section("other", placeAnswer.replace("Gate.test", "Other.test"));
  for (const text of [malformed + stale, stale + malformed]) {
    const issues = await statementCitationErrors(api, text + pending + other, () => undefined);
    assert.equal(issues.filter((issue) => issue.includes("Expected place answer")).length, 1);
    assert.deepEqual(issues.filter((issue) => !issue.includes("Expected place answer")), [
      "Missing test file src/Lost.test.ts", "Missing test file src/Other.test.ts",
    ]);
  }
});

test.each(declarationHeadings)("visible citations after comments and Unicode spaces in %s answers", async (level, target) => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const title = placeHeading + level + " @evidence " + target + "\n\nThe opening retains its frame.\n\n";
  const review = "<!-- @evidenceReview " + target + " Checked `src/Hidden.test.ts#review`. -->";
  const hidden = "`src/Hidden.test.ts#example`";
  const code = [
    "    " + hidden, "\t" + hidden, "    " + review + " " + hidden,
    "```md", "<!-- revision", "--> " + hidden, "```", "~~~", hidden, "~~~",
    "<pre>", hidden, "</pre>", "<!--", hidden, "-->", review,
  ].join("\n");
  const check = (body: string, status = true) => statementCitationErrors(api,
    title + body + "\n\n- satisfied: " + status + "\n",
    (file) => file === "src/Gate.test.ts" ? 'test("fits", () => {});' : undefined);
  const visible = [
    "Covered by <!-- revision", "--> `src/Lost.test.ts#missing`",
    review + " `src/Gate.test.ts#lost`",
    "\u00a0`src/Standalone.test.ts#missing`",
    "<!-- first --> <!-- second --> See `src/End.test.ts#missing`.",
  ].join("\n");
  assert.deepEqual(await check(code), []);
  assert.deepEqual(await check(visible, false), []);
  assert.deepEqual(await check(review + " `src/Gate.test.ts#fits`"), []);
  assert.deepEqual(await check(visible.replaceAll("\n", "\r\n")), [
    "Missing test file src/Lost.test.ts",
    "Missing case src/Gate.test.ts#lost",
    "Missing test file src/Standalone.test.ts",
    "Missing test file src/End.test.ts",
  ]);
});

test.each(["###", "####", "  ###"])("visible citations in %s answers use the declaration's status", async (level) => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const check = (text: string) => statementCitationErrors(api, placeHeading + text, () => undefined);
  const body = placeAnswer.replace("##", level).replace(placeTarget, "page.md#ports");
  assert.deepEqual(await check(body.replace("true", "false")), []);
  assert.deepEqual(await check(body), ["Missing test file src/Gate.test.ts"]);
  assert.deepEqual(await check(body.replace("Covered by ", "").replace("`.", "`")), ["Missing test file src/Gate.test.ts"]);
  assert.ok((await check(body.replace("page.md#ports", placeTarget))).some((issue) => issue.includes("Expected place answer")));
});

test.each([placeTarget, "page.md#ports"])("place citations between inline comment delimiters stay visible for %s", async (target) => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const body = placeAnswer.replace(placeTarget, target).replace("Covered by `src/Gate.test.ts#fits`.",
    "Checked `<!--` against `src/Lost.test.ts#missing` and `-->`.");
  const check = (text: string) => statementCitationErrors(api, placeHeading + placeReview + text, () => undefined);
  assert.deepEqual(await check(body), ["Missing test file src/Lost.test.ts"]);
  assert.deepEqual(await check(body.replace("true", "false")), []);
});

test("place citations ignore fenced examples in an independent review", async () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const missing = placeAnswer.replace("Gate.test.ts#fits", "Lost.test.ts#missing");
  for (const fence of ["```", "~~~~"]) {
    const review = headingReview + "\n" + fence + "md\n" + missing + fence + "\n";
    const check = (text: string) => statementCitationErrors(api, placeHeading + text + review,
      (file) => file === "src/Gate.test.ts" ? 'test("fits", () => {});' : undefined);
    assert.deepEqual(await check(placeAnswer), []);
    assert.deepEqual(await check(missing), ["Missing test file src/Lost.test.ts"]);
  }
});

test("place citations end at a separate review heading", async () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const check = (body: string): Promise<string[]> => statementCitationErrors(api, placeHeading + body,
    (file) => file === "src/Gate.test.ts" ? 'test("fits", () => {});' : undefined);
  for (const level of ["##", "###", "####"]) {
    const review = headingReview.replace("###", level);
    assert.deepEqual(await check(placeAnswer + review), []);
    assert.deepEqual(await check(placeAnswer.replace("fits", "missing") + review), ["Missing case src/Gate.test.ts#missing"]);
    assert.deepEqual(await check(review + placeAnswer), []);
    assert.deepEqual(await check(placeAnswer.replace("true", "false") + review), []);
  }
});

test("place citations require the prescribed answer and ignore reviews and pending work", async () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const check = (body: string): Promise<string[]> => statementCitationErrors(api, placeHeading + body,
    (file) => file === "src/Gate.test.ts" ? 'test("fits", () => {});' : undefined);
  assert.deepEqual(await check(placeReview), []);
  assert.deepEqual(await check((placeReview + placeAnswer + placeReview).replaceAll("\n", "\r\n")), []);
  assert.deepEqual(await check(placeAnswer.replace("fits", "missing")), ["Missing case src/Gate.test.ts#missing"]);
  assert.deepEqual(await check(placeAnswer.replace("true", "false").replace("Gate.test", "Lost.test")), []);
  const missing = placeAnswer.replace("fits", "missing");
  const pending = placeAnswer.replace("true", "false").replace("Gate.test", "Lost.test");
  assert.deepEqual(await check(pending + placeHeading + missing), ["Missing case src/Gate.test.ts#missing"]);
  assert.deepEqual(await check(placeReview + missing.replace(placeTarget, "page.md#ports")), ["Missing case src/Gate.test.ts#missing"]);
  assert.deepEqual(await check(placeComment.replace(placeTarget, "page.md#ports")), []);
  assert.ok((await check(placeComment + placeAnswer)).some((issue) => issue.includes("Expected place answer")));
  assert.ok((await check(placeAnswer + mixedReview)).some((issue) => issue.includes("Expected place answer")));
  assert.ok((await check(mixedReview + placeAnswer)).some((issue) => issue.includes("Expected place answer")));
  for (const [kind, body] of invalidAnswers)
    assert.ok((await check(body)).some((issue) => issue.includes("Expected place answer")), kind);
});

/** Each package selects primitives and their answers under its own root. */
async function checkCatalog(member: string): Promise<void> {
  const { claims } = await configuration(member);
  const dir: string = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "catalog-scope-")));
  const config: string = path.join(dir, "evidence.config.json");
  function write(file: string, body: string): void {
    const target: string = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  const contracts: string = ".agents/skills/contracts/";
  const model: string = "src/models/core/Block.ts";
  const group: string = "predicate/models/core/Block.md";
  const folders = declarations[member]!;
  const block = "primitives";
  const rules = contracts + block + ".md";
  const answer: string =
    "## @evidence " + rules + "#ports\n\nThe socket faces out.\n\n- satisfied: true\n\n" +
    "## @evidence " + rules + "#travel\n\nThe pin reaches its stop.\n\n- satisfied: true\n\n";
  const first: string = "# " + model + "#Block.part\n\n" + answer;
  const second: string = "# " + model + "#Maker.part\n\n" + answer;
  try {
    write("evidence.config.json", JSON.stringify({ claims }));
    const expected = new Map<string, string[]>();
    const places = member === "environments";
    if (places) write(contracts + "clauses.md", "# Places\n\n## API composition\n");
    for (const [name, folder] of Object.entries(folders)) {
      const source = "src/" + folder + "/Example.ts";
      const reference = contracts + contractPage(member, folder) + ".md";
      write(source, "export namespace Example { export function part(): void {} }\n");
      if (places) {
        write("src/" + folder + "/index.ts", 'export * from "./Example";\n');
        write("src/" + folder + "/public.ts", 'export { Example as Alias } from "./Example";\n');
      }
      if (!places) write(reference, "# Shapes\n\n## Ports\n\n## Travel\n");
      const response = places
        ? "## @evidence " + reference + "#api-composition\n\nThe opening retains its frame.\n\n- satisfied: true\n"
        : answer.replaceAll(rules, reference);
      write("predicate/" + folder + "/Example.md", "# " + source + "#Example.part\n\n" + response);
      const entries = [source + "#Example#part"];
      if (member === "archetypes" && folder === block) {
        write(model, "export namespace Block { export function part(): void {} }\n" +
          "export interface Maker { part(): void; }\n");
        write("src/models/core/Block.test.ts", "export function helper(): void {}");
        write(group, first + second);
        entries.push(model + "#Block#part", model + "#Maker#part");
      }
      expected.set(name, entries.sort());
    }
    write("src/internal/private.ts", "export function helper(): void {}");
    const { report, graphInput } = await EvidenceChecker.analyze(config);
    assert.equal(report.exitCode, 0, JSON.stringify(report.diagnostics));
    assert.equal(report.counts.activeClaims, claims.length);
    for (const [name, entries] of expected) {
      const selected = graphInput.claims[claims.findIndex((claim) => claim.name === name)];
      assert.ok(selected, name);
      if (places) {
        assert.equal(selected.unitIds.length, 1);
        const paths = selected.inventory.addresses.filter(({ unitId }) => unitId === selected.unitIds[0]);
        assert.deepEqual(paths.map(({ file }) => path.basename(file)).sort(), ["Example.ts", "index.ts", "public.ts"]);
      }
      assert.deepEqual(places ? predicateDefinitions(dir, selected, "environments") : addresses(dir, selected), entries);
      const reference = contracts + contractPage(member, folders[name]!) + ".md";
      assert.deepEqual(addresses(dir, selected.references[0]!), places
        ? [reference + "#api-composition"] : [reference + "#ports", reference + "#travel"]);
    }
    if (places) {
      const folder = "predicate/templates/";
      const mirror = folder + "Example.md";
      const barrel = folder + "index.md";
      const original = fs.readFileSync(path.join(dir, mirror), "utf8");
      const alias = original.replace("templates/Example.ts", "templates/index.ts");
      const check = async (file: string, body: string): Promise<void> => {
        write(file, body);
        const result = await EvidenceChecker.analyze(config);
        // The binder accepts both spellings and does not require the Markdown file to mirror the source.
        assert.equal(result.report.exitCode, 0, JSON.stringify(result.report.diagnostics));
        for (const claim of result.graphInput.claims) predicateDefinitions(dir, claim, "environments");
      };
      await check(mirror, original);
      await assert.rejects(check(mirror, alias), /Noncanonical owner/u);
      const heading = original.slice(0, original.indexOf("## @evidence"));
      const answer = original.slice(heading.length);
      for (const body of [heading, heading + placeReview, original + "\n" + answer]) {
        write(mirror, body);
        const result = await EvidenceChecker.analyze(config);
        const templates = result.graphInput.claims.find(({ name }) => name === "environment templates")!;
        assert.throws(() => predicateDefinitions(dir, templates, "environments"), /Expected one answer per place function/u);
      }
      write(mirror, original.replace("true", "false"));
      const reported = await EvidenceChecker.analyze(config);
      assert.equal(reported.report.exitCode, 1);
      assert.ok(reported.report.diagnostics.some(({ code }) => code === "graph-unsatisfied"));
      for (const claim of reported.graphInput.claims) predicateDefinitions(dir, claim, "environments");
      fs.unlinkSync(path.join(dir, mirror));
      const partial = await EvidenceChecker.analyze(config);
      assert.ok(partial.report.diagnostics.some(({ code }) => code === "evidence-files-empty"));
      assert.throws(() => {
        for (const claim of partial.graphInput.claims) predicateDefinitions(dir, claim, "environments");
      }, /Missing predicate owner/u);
      await assert.rejects(check(barrel, original), /Wrong predicate mirror/u);
      await assert.rejects(check(barrel, alias), /Noncanonical owner/u);
    }
    if (member !== "archetypes") return;
    for (const [body, code] of [
      [first, "graph-checklist-missing"],
      [first.replace("#ports", "") + second, "graph-checklist-aggregate"],
      [first.replace("true", "false") + second, "graph-unsatisfied"],
      [first.replace("true", "maybe") + second, "graph-malformed-satisfaction"],
      [first + second.replace("Maker.part", "Maker.lost"), "evidence-files-owner"],
    ] as const) {
      write(group, body);
      const broken = await EvidenceChecker.check(config);
      assert.ok(broken.exitCode > 0);
      assert.ok(broken.diagnostics.some((entry) => entry.code === code), JSON.stringify(broken.diagnostics));
    }
    fs.unlinkSync(path.join(dir, group));
    assert.ok((await EvidenceChecker.check(config)).exitCode > 0);
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
}
