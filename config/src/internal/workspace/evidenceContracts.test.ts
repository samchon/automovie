import {
  EvidenceChecker,
  EvidenceConfigLoader,
  EvidenceFileGlob,
  type IEvidenceCheckReport,
  type IEvidenceConfig,
  type IEvidenceInventory,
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
import { statementCitationErrors } from "./statementCitationErrors.ts";
import { testCitationErrors } from "./testCitationErrors.ts";

const packages: string[] = [
  "archetypes", "compiler", "environments", "geometry", "kinematics", "motions", "physics",
];

/** Discover the file the checker selects in each package. */
async function configuration(name: string): Promise<IEvidenceConfig> {
  const home: string = path.join(findWorkspaceRoot(process.cwd()), "packages", name);
  const file: string = await EvidenceConfigLoader.locate(undefined, home);
  assert.equal(file, fs.realpathSync.native(path.join(home, "evidence.config.ts")));
  return (await import(pathToFileURL(file).href)).default;
}

/** Resolve selected units to the file and symbol path a statement must address. */
function addresses(
  root: string,
  { inventory, unitIds }: { inventory: IEvidenceInventory; unitIds: string[] },
): string[] {
  const selected = new Set(unitIds);
  const result = inventory.addresses.filter((entry) => selected.has(entry.unitId))
    .map(({ file, segments }) =>
      [path.relative(root, file).replaceAll("\\", "/"), ...segments].join("#"),
    );
  assert.equal(result.length, unitIds.length);
  return result.sort();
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

function checkPages(name: string, pages: string[], documents: Map<string, string>): void {
  const unclaimed: string[] = [];
  if (name === "archetypes") {
    unclaimed.push("catalog");
    const criteria = documents.get("catalog");
    assert.ok(criteria && criteria.includes("## Declaration and composition coverage"));
    assert.ok(criteria.includes("## Variation and cost"));
  }
  const headings = declarations[name] ? ["No hidden calculation"] :
    name === "compiler" ? ["Ownership and demand"] :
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
    const pages = names ? Object.values(names) : ["clauses"];
    const scopes: IScope[] = [];
    const directory = path.join(home, ".agents/skills/contracts");
    const documents = new Map(fs.readdirSync(directory)
      .filter((file) => file.endsWith(".md") && file !== "SKILL.md")
      .map((file) => [file.slice(0, -3), fs.readFileSync(path.join(directory, file), "utf8")]));
    checkPages(name, pages, documents);
    for (const claim of config.claims) {
      const page = names ? names[claim.name!] : "clauses";
      assert.ok(page, claim.name);
      assert.notEqual(claim.disabled, true);
      assert.equal(claim.severity ?? config.severity ?? "error", "error");
      assert.equal(claim.type, "typescript");
      assert.equal(claim.symbol, "function");
      assert.equal(claim.root, "src");
      const source = new EvidenceFileGlob(claim.files);
      assert.ok(sources.some((file) => source.matches(file)), claim.name);
      if (!names) assert.equal(claim.evidenceFiles, undefined);
      scopes.push({ page, source, evidence: claim.evidenceFiles && new EvidenceFileGlob(claim.evidenceFiles) });
      const refs = [claim.reference].flat();
      assert.equal(refs.length, 1);
      const ref = refs[0]!;
      assert.ok(ref.type === "markdown" && ref.symbol === "h2");
      assert.ok(ref.checklist && ref.requireSatisfied && ref.noEvidenceExclude);
      assert.equal(ref.severity ?? "error", "error");
      assert.equal(ref.root ?? ".", ".");
      assert.deepEqual(ref.files, [".agents/skills/contracts/" + page + ".md"]);
    }
    assert.deepEqual(scopes.map(({ page }) => page).sort(), [...pages].sort());
    if (names) {
      const barrel = fs.readFileSync(path.join(home, "src/index.ts"), "utf8");
      assert.deepEqual(barrel.trim().split(/\r?\n/u).sort(),
        pages.map((page) => 'export * from "./' + page + '";').sort());
      checkDeclarations(sources, scopes);
    } else {
      for (const file of sources) {
        const publicFile = !/(^|\/)(internal|executable)\//u.test(file) && !/\.test\./u.test(file);
        assert.equal(scopes.filter(({ source }) => source.matches(file)).length, Number(publicFile), name + "/" + file);
      }
    }
  }
});

test("refuses a claim on a missing page", () => {
  const documents = new Map<string, string>();
  const check = (): void => checkPages("environments", ["primitives", "templates"], documents);
  assert.throws(check, /Missing page primitives/u);
  documents.set("primitives", "## No hidden calculation\n## Extra clause\n");
  assert.throws(check, /primitives/u);
  documents.set("primitives", "## No hidden calculation\n");
  assert.throws(check, /Missing page templates/u);
  documents.set("templates", "## No hidden calculation\n");
  check();
  documents.set("obsolete", "# Unclaimed");
  assert.throws(check);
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

test("refuses a true statement that cites a missing case", () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const tests = (file: string): string | undefined => file === "src/Block.test.ts" ? 'test("fits", () => {});' : undefined;
  const statement = "## @evidence page.md#ports\n\n`src/Block.test.ts#fits`\n\n- satisfied: true\n";
  assert.deepEqual(statementCitationErrors(api, statement, tests), []);
  assert.deepEqual(statementCitationErrors(api, statement.replace("fits", "lost"), tests),
    ["Missing case src/Block.test.ts#lost"]);
  assert.deepEqual(statementCitationErrors(api, statement, () => undefined), ["Missing test file src/Block.test.ts"]);
  for (const source of [
    '// test("fits", () => {});',
    'test.skip("fits", () => {});',
    'describe.skip("shape", () => { it("fits", () => {}); });',
    'const sample = `test("fits", () => {});`;',
  ])
    assert.deepEqual(statementCitationErrors(api, statement, () => source), ["Missing case src/Block.test.ts#fits"]);
});

test("accepts a false statement that names a case as missing", () => {
  const api = new API({ cwd: process.cwd() });
  onTestFinished(() => api.close());
  const statement = "## @evidence page.md#ports\n\nMissing `src/Block.test.ts#fits`.\n\n- satisfied: false\n";
  assert.deepEqual(statementCitationErrors(api, statement, () => undefined), []);
});

test("the checker requires all three answers once on each public function and method", async (): Promise<void> => {
  const dir: string = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "contract-scope-")));
  const file: string = path.join(dir, "evidence.config.json");
  const rules: string = ".agents/skills/contracts/clauses.md";
  const source: string = "src/shapes/edge.ts";
  function write(name: string, body: string): void {
    const target: string = path.join(dir, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  const owner: string = "@evidence " + rules +
    "#ownership-and-demand Only the requested edge is read. (satisfied: true)";
  const cost: string = "@evidence " + rules +
    "#calculation-accuracy-and-efficiency One read returns the expected length. (satisfied: true)";
  const reuse: string = "@evidence " + rules +
    "#reuse-and-preparation Repeated reads reuse the prepared reader with zero rebuilds. (satisfied: true)";
  const all: string = owner + "\n * " + cost + "\n * " + reuse;
  function code(first: string, second: string): string {
    return "export interface Reader {\n/**\n * " + first +
      "\n */\nread(): number;\nlength: number;\n}\n/**\n * " + second +
      "\n */\nexport function edge(reader: Reader): number { return reader.read(); }\n";
  }
  try {
    write("evidence.config.json", JSON.stringify(await configuration("kinematics")));
    const root: string = findWorkspaceRoot(process.cwd());
    write(rules, fs.readFileSync(path.join(root, "packages/kinematics", rules), "utf8"));
    write(source, code(all, all));
    const { report, graphInput, graph } = await EvidenceChecker.analyze(file);
    assert.equal(report.exitCode, 0, JSON.stringify(report.diagnostics));
    assert.equal(report.counts.activeClaims, 1);
    const claim = graphInput.claims[0]!;
    assert.deepEqual(addresses(dir, claim), [source + "#Reader#read", source + "#edge"]);
    assert.deepEqual(addresses(dir, claim.references[0]!), [
      rules + "#calculation-accuracy-and-efficiency",
      rules + "#ownership-and-demand",
      rules + "#reuse-and-preparation",
    ]);
    assert.equal(graph.claims[0]!.obligations[0]!.edges.length, 6);
    for (const [body, issue] of [
      [code("", all), "graph-checklist-missing"],
      [code(owner + "\n * " + cost, all), "graph-checklist-missing"],
      [code(all, cost + "\n * " + reuse), "graph-checklist-missing"],
      [code(all, all + "\n * " + cost), "graph-duplicate-evidence"],
      [code(all.replace("true", "false"), all), "graph-unsatisfied"],
      [code(all, all.replace(reuse, reuse.replace("true", "false"))), "graph-unsatisfied"],
      [code(all, all.replace(" (satisfied: true)", "")), "graph-missing-satisfaction"],
      [code(all, all.replace("true", "maybe")), "graph-malformed-satisfaction"],
      [code(all.replace("@evidence ", "@evidenceExclude "), all), "graph-forbidden-exclusion"],
      [code(all, all.replace("#ownership-and-demand", "")), "graph-checklist-aggregate"],
    ] as const) {
      write(source, body);
      const broken: IEvidenceCheckReport = await EvidenceChecker.check(file);
      assert.equal(broken.exitCode, 1, JSON.stringify(broken.diagnostics));
      assert.ok(broken.diagnostics.some((entry) => entry.code === issue), JSON.stringify(broken.diagnostics));
    }
    write(source, code(all, all));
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
  const pages = declarations[member]!;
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
    for (const [name, page] of Object.entries(pages)) {
      const source = "src/" + page + "/Example.ts";
      const reference = contracts + page + ".md";
      write(source, "export namespace Example { export function part(): void {} }\n");
      write(reference, "# Shapes\n\n## Ports\n\n## Travel\n");
      write("predicate/" + page + "/Example.md", "# " + source + "#Example.part\n\n" +
        answer.replaceAll(rules, reference));
      const entries = [source + "#Example#part"];
      if (member === "archetypes" && page === block) {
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
      assert.deepEqual(addresses(dir, selected), entries);
      const reference = contracts + pages[name] + ".md";
      assert.deepEqual(addresses(dir, selected.references[0]!), [reference + "#ports", reference + "#travel"]);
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
