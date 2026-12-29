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
  "archetypes", "environments", "compiler", "film", "geometry", "kinematics", "physics", "render",
];

/** Discover the file the checker selects in each package. */
async function configuration(name: string): Promise<IEvidenceConfig> {
  const home: string = path.join(findWorkspaceRoot(process.cwd()), "packages", name);
  const file: string = await EvidenceConfigLoader.locate(undefined, home);
  assert.equal(file, fs.realpathSync.native(path.join(home, "evidence.config.ts")));
  return (await import(pathToFileURL(file).href)).default;
}

/** Expected headings are independent of the checker's discovered population. */
const clauses: Record<string, string[]> = {
  models: ["Model compiler boundary", "No hidden calculation", "Feature promise test"],
  environments: ["Environment compiler boundary", "No hidden calculation", "Feature promise test"],
  primitives: ["Environment compiler boundary", "No hidden calculation", "Feature promise test"],
  templates: ["Primitive composition", "No hidden calculation", "Feature promise test"],
  archetypePrimitives: ["Primitive compiler boundary", "No hidden calculation", "Feature promise test"],
  clauses: ["Ownership and demand", "Calculation, accuracy and efficiency", "Reuse and preparation"],
};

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

/** The catalog sets criteria for two clauses. Its package-wide promises have their own tests.
 *
 * | Original obligation | Current clause or check |
 * | --- | --- |
 * | Model compiler boundary | models.md, Model compiler boundary |
 * | Environment compiler boundary | environments.md, Environment compiler boundary |
 * | No hidden calculation | Each declaration's No hidden calculation |
 * | Feature promise test | Each declaration's Feature promise test |
 * | Declaration and composition coverage | Each compiler boundary, Primitive composition and both catalogCoverage tests |
 * | Variation and cost | Each Feature promise test and the primitive verification criteria |
 * | Package independence | declarationInventory and the SDK import and manifest checks |
 */
const declarations: Record<string, Record<string, string>> = {
  archetypes: {
    "model declarations and compositions": "models",
    "archetype primitives": "primitives",
    "archetype templates": "templates",
    "environment declarations and spaces": "environments",
  },
  environments: {
    "environment primitives": "primitives",
    "environment templates": "templates",
  },
};

function checkPages(name: string, pages: string[], documents: Map<string, string>): void {
  const unclaimed: string[] = [];
  if (name === "archetypes") {
    unclaimed.push("catalog");
    const criteria = documents.get("catalog");
    assert.ok(criteria && criteria.includes("## Declaration and composition coverage"));
    assert.ok(criteria.includes("## Variation and cost"));
    for (const page of pages) {
      const body = documents.get(page);
      assert.ok(body, "Missing page " + page);
      for (const anchor of ["declaration-and-composition-coverage", "variation-and-cost"])
        assert.ok(body.includes("](catalog.md#" + anchor + ")"), page + ": " + anchor);
    }
  }
  for (const page of pages) {
    const body = documents.get(page);
    assert.ok(body, "Missing page " + page);
    const key = name === "archetypes" && page === "primitives" ? "archetypePrimitives" : page;
    assert.deepEqual(Array.from(body.matchAll(/^## (.+)$/gmu), (match) => match[1]), clauses[key], page);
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
      assert.equal(JSON.parse(fs.readFileSync(path.join(home, "package.json"), "utf8")).scripts.evidence,
        "evidence check");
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
  documents.set("primitives", "## Environment compiler boundary\n");
  assert.throws(check, /primitives/u);
  documents.set("primitives", clauses.primitives!.map((heading) => "## " + heading).join("\n"));
  assert.throws(check, /Missing page templates/u);
  documents.set("templates", clauses.templates!.map((heading) => "## " + heading).join("\n"));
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

test("file-routed engines enforce all three clauses across grouped predicate files", async (): Promise<void> => {
  const root: string = findWorkspaceRoot(process.cwd());
  const rules: string = ".agents/skills/contracts/clauses.md";
  const expectedRefs: string[] = [
    rules + "#calculation-accuracy-and-efficiency",
    rules + "#ownership-and-demand",
    rules + "#reuse-and-preparation",
  ];
  for (const member of ["exchange", "recovery", "viewer"] as const) {
    const cfg: IEvidenceConfig = await configuration(member);
    const home: string = path.join(root, "packages", member);
    const contractDir: string = path.join(home, ".agents/skills/contracts");
    const documents = new Map(fs.readdirSync(contractDir)
      .filter((entry) => entry.endsWith(".md") && entry !== "SKILL.md")
      .map((entry) => [entry.slice(0, -3), fs.readFileSync(path.join(contractDir, entry), "utf8")]));
    checkPages(member, ["clauses"], documents);
    for (const claim of cfg.claims) {
      assert.notEqual(claim.disabled, true);
      assert.equal(claim.severity ?? cfg.severity ?? "error", "error");
      assert.equal(claim.type, "typescript");
      assert.equal(claim.root, "src");
      assert.deepEqual(claim.evidenceFiles, ["predicate/**/*.md"]);
      const refs = [claim.reference].flat();
      assert.equal(refs.length, 1);
      const ref = refs[0]!;
      assert.ok(ref.type === "markdown" && ref.symbol === "h2");
      assert.ok(ref.checklist && ref.requireSatisfied && ref.noEvidenceExclude);
      assert.deepEqual(ref.files, [rules]);
    }
    const dir: string = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "engine-file-route-")));
    const file: string = path.join(dir, "evidence.config.json");
    const write = (name: string, body: string): void => {
      const target: string = path.join(dir, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, body);
    };
    const ext: string = member === "viewer" ? ".tsx" : ".ts";
    const source: string = "src/sample/Entry" + ext;
    const pred: string = "predicate/sample/Entry.md";
    const ownerSection: string = "## @evidence " + rules + "#ownership-and-demand\n\nBoundary holds.\n\n- satisfied: true\n\n";
    const costSection: string = "## @evidence " + rules + "#calculation-accuracy-and-efficiency\n\nBounded work.\n\n- satisfied: true\n\n";
    const reuseSection: string = "## @evidence " + rules + "#reuse-and-preparation\n\nReuses prepared state.\n\n- satisfied: true\n\n";
    const allSections: string = ownerSection + costSection + reuseSection;
    const firstHeader: string = "# " + source + "#Entry.read\n\n";
    const secondHeader: string = member === "recovery"
      ? "# " + source + "#Entry.LIMIT\n\n"
      : "# " + source + "#Reader.read\n\n";
    const sourceBody: string = member === "recovery"
      ? "export namespace Entry {\n  export function read(): number { return 1; }\n  export const LIMIT: number = 1;\n}\n"
      : "export interface Reader { read(): number; }\nexport namespace Entry { export function read(r: Reader): number { return r.read(); } }\n";
    try {
      write("evidence.config.json", JSON.stringify(cfg));
      write(rules, fs.readFileSync(path.join(home, rules), "utf8"));
      write(source, sourceBody);
      write(pred, firstHeader + allSections + secondHeader + allSections);
      const { report, graphInput, graph } = await EvidenceChecker.analyze(file);
      assert.equal(report.exitCode, 0, member + ": " + JSON.stringify(report.diagnostics));
      assert.equal(report.counts.activeClaims, cfg.claims.length);
      for (const claim of graphInput.claims) {
        assert.deepEqual(addresses(dir, claim.references[0]!), expectedRefs, member);
      }
      const totalEdges: number = graph.claims.reduce(
        (sum, entry) => sum + entry.obligations[0]!.edges.length,
        0,
      );
      assert.equal(totalEdges, 6, member);
      for (const [body, code] of [
        [firstHeader + ownerSection + costSection + secondHeader + allSections, "graph-checklist-missing"],
        [firstHeader + allSections + secondHeader + ownerSection + costSection + reuseSection.replace("true", "false"), "graph-unsatisfied"],
        [firstHeader + allSections.replace("#reuse-and-preparation", "") + secondHeader + allSections, "graph-checklist-aggregate"],
        [firstHeader + allSections + secondHeader.replace(".read", ".missing").replace(".LIMIT", ".MISSING") + allSections, "evidence-files-owner"],
      ] as const) {
        write(pred, body);
        const broken: IEvidenceCheckReport = await EvidenceChecker.check(file);
        assert.ok(broken.exitCode > 0, member + " " + code);
        assert.ok(broken.diagnostics.some((entry) => entry.code === code), member + ": " + JSON.stringify(broken.diagnostics));
      }
      fs.unlinkSync(path.join(dir, pred));
      const emptyPred: IEvidenceCheckReport = await EvidenceChecker.check(file);
      assert.ok(emptyPred.exitCode > 0, member + " empty predicate");
    } finally {
      fs.rmSync(dir, { recursive: true });
    }
  }
});

test("the catalog keeps both declaration roles and every callback on its own checklist", async (): Promise<void> => {
  for (const member of ["archetypes", "environments"]) await checkCatalog(member);
});

/** Both packages publish primitives, but their selectors and answers belong to different roots. */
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
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
}
