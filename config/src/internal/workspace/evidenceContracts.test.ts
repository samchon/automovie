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
import { test } from "vitest";

import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";

const packages: string[] = [
  "archetypes", "compiler", "film", "geometry", "kinematics", "physics", "render",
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
  catalog: ["Declaration and composition coverage", "Variation and cost"],
  work: ["Ownership and demand", "Reuse and preparation", "Calculation and accuracy", "Representation and proof"],
  compiler: ["No subject knowledge", "Isolation, demand and boundaries", "Honest findings and public verification"],
  geometry: ["No subject knowledge", "Named method", "Promise on unrelated rigs"],
  kinematics: ["No subject knowledge", "Named method", "Statelessness, least work and findings", "Promise on unrelated rigs"],
  physics: ["No subject knowledge", "Named method and scaling", "Request-scoped purity and determinism",
    "Conservation, tolerance integrity and staged cost", "Promise across scales and unrelated inputs"],
  film: ["No subject knowledge", "Named method", "Promise on unrelated rigs"],
  render: ["No subject knowledge", "Named method and scaling", "State, resources and findings", "Promise on unrelated scenes"],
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

test("the contract scopes include each public source once and have live checklist targets", async (): Promise<void> => {
  const root: string = findWorkspaceRoot(process.cwd());
  for (const name of packages) {
    const config: IEvidenceConfig = await configuration(name);
    const home: string = path.join(root, "packages", name);
    const sources: string[] = fs.readdirSync(path.join(home, "src"), { withFileTypes: true })
      .flatMap((entry): string[] => {
        if (!entry.isDirectory()) return [entry.name];
        if (entry.name === "internal" || entry.name === "executable")
          return [entry.name + "/private.ts"];
        return fs.readdirSync(path.join(home, "src", entry.name), { recursive: true, encoding: "utf8" })
          .map((file: string): string => entry.name + "/" + file.replaceAll("\\", "/"));
      }).filter((file: string): boolean => /\.[cm]?tsx?$/u.test(file));
    const functions = config.claims.filter((claim) =>
      claim.type === "typescript" && claim.symbol === "function",
    ).map((claim) => ({
      source: new EvidenceFileGlob(claim.files),
      evidence: new EvidenceFileGlob(claim.evidenceFiles!),
    }));
    const groups = config.claims.filter((claim) => claim.type === "markdown");
    const pages: string[] = name === "archetypes"
      ? ["models", "environments", "catalog"]
      : name === "film" ? ["clauses", "clauses", "work"] : ["clauses", "work"];
    assert.deepEqual(config.claims.map((claim) => claim.symbol),
      pages.map((page, index) => page === "catalog" || page === "work"
        ? "file" : name === "film" && index === 1 ? "property" : "function"));
    assert.equal(groups.length, 1, name);
    assert.equal(groups[0]!.symbol, "file");
    assert.deepEqual(groups[0]!.files, ["AGENTS.md"]);
    assert.ok(fs.statSync(path.join(home, "AGENTS.md")).isFile());
    for (const [index, claim] of config.claims.entries()) {
      assert.notEqual(claim.disabled, true);
      assert.equal(claim.severity ?? config.severity ?? "error", "error");
      if (claim.type === "typescript") {
        assert.equal(claim.root, "src");
        const glob = new EvidenceFileGlob(claim.files);
        assert.ok(sources.some((file: string): boolean => glob.matches(file)), claim.name);
      }
      const refs = [claim.reference].flat();
      assert.equal(refs.length, 1);
      for (const ref of refs) {
        assert.ok(ref.type === "markdown" && ref.symbol === "h2");
        assert.ok(ref.checklist && ref.requireSatisfied && ref.noEvidenceExclude);
        assert.equal(ref.severity ?? "error", "error");
        const page: string = pages[index]!;
        assert.equal(ref.root ?? ".", page === "work" && name !== "compiler" ? "../compiler" : ".");
        assert.deepEqual(ref.files, [`.agents/skills/contracts/${page}.md`]);
        for (const file of ref.files) {
          const body: string = fs.readFileSync(path.resolve(home, ref.root ?? ".", file), "utf8");
          assert.deepEqual(
            Array.from(body.matchAll(/^## (.+)$/gmu), (match) => match[1]),
            clauses[page === "clauses" ? name : page],
            name + "/" + file,
          );
        }
      }
    }
    for (const file of sources) {
      const publicFile: boolean =
        !/(^|\/)(internal|executable)\//u.test(file) && !/\.test\./u.test(file);
      const selected = functions.filter(({ source }) => source.matches(file));
      if (name === "archetypes" && file === "index.ts") {
        const barrel: string = fs.readFileSync(path.join(home, "src", file), "utf8");
        assert.match(barrel, /^(?:export \* from "\.\/(?:models|environments)";\s*)+$/u);
        continue;
      }
      assert.equal(selected.length, Number(publicFile), name + "/" + file);
      if (publicFile) {
        const mirror: string = "predicate/" + file.replace(/\.[cm]?tsx?$/u, ".md");
        assert.ok(selected[0]!.evidence.matches(mirror), mirror);
      }
    }
  }
});

test("the checker separates package obligations from public calls and rejects missing or stale answers", async (): Promise<void> => {
  const dir: string = fs.mkdtempSync(path.join(os.tmpdir(), "contract-scope-"));
  function write(file: string, body: string): void {
    const target: string = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  const file: string = path.join(dir, "geometry/evidence.config.json");
  const work: string = ".agents/skills/contracts/work.md";
  const answer: string = "# AGENTS.md\n\n## @evidence " + work +
    "#cost\n\nOnly the changed edge is visited.\n\n- satisfied: true\n";
  try {
    write("geometry/evidence.config.json", JSON.stringify(await configuration("geometry")));
    write("geometry/AGENTS.md", "# Shapes\n");
    write("geometry/src/shapes/edge.ts", "export function edge(): number { return 2; }");
    write("geometry/.agents/skills/contracts/clauses.md", "# Rules\n\n## Shape\n");
    write("compiler/" + work, "# Work\n\n## Cost\n");
    write("geometry/predicate/shapes/edge.md", "# src/shapes/edge.ts#edge\n\n" +
      "## @evidence .agents/skills/contracts/clauses.md#shape\n\nTwo endpoints.\n\n- satisfied: true\n");
    async function check(text: string): Promise<IEvidenceCheckReport> {
      write("geometry/predicate/work.md", text);
      return EvidenceChecker.check(file);
    }
    const missingGroup = await EvidenceChecker.check(file);
    assert.equal(missingGroup.exitCode, 1, JSON.stringify(missingGroup.diagnostics));
    assert.ok(missingGroup.diagnostics.some((entry) => entry.code === "graph-checklist-missing"));
    const valid = await check(answer);
    assert.equal(valid.exitCode, 0, JSON.stringify(valid.diagnostics));
    assert.equal(valid.counts.activeClaims, 2);
    const empty = await check("");
    assert.equal(empty.exitCode, 2);
    assert.ok(empty.diagnostics.some((entry) => entry.code === "inventory-incomplete"));
    for (const [invalid, code] of [
      [answer.replace("true", "false"), "graph-unsatisfied"],
      [answer.replace("- satisfied: true", ""), "graph-missing-satisfaction"],
      [answer.replace("@evidence ", "@evidenceExclude "), "graph-forbidden-exclusion"],
    ] as const) {
      const report = await check(invalid);
      assert.equal(report.exitCode, 1, JSON.stringify(report.diagnostics));
      assert.ok(report.diagnostics.some((entry) => entry.code === code), code);
    }
    write("compiler/" + work, "# Work\n\n## Cost\n\n## Isolation\n");
    const missing = await check(answer);
    assert.equal(missing.exitCode, 1);
    assert.deepEqual(missing.diagnostics.map((entry) => entry.code), ["graph-checklist-missing"]);
    assert.match(missing.diagnostics[0]!.message, /isolation/u);
    const stale = await check(answer.replace("# AGENTS.md", "# retired.md"));
    assert.equal(stale.exitCode, 2, JSON.stringify(stale.diagnostics));
    assert.ok(stale.diagnostics.some((entry) => entry.code === "evidence-files-owner"));
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

test("the catalog keeps both declaration roles and every callback on its own checklist", async (): Promise<void> => {
  const dir: string = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), "catalog-scope-")));
  const config: string = path.join(dir, "evidence.config.json");
  function write(file: string, body: string): void {
    const target: string = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  const contracts: string = ".agents/skills/contracts/";
  const model: string = "src/models/core/Block.ts";
  const layout: string = "src/environments/Zone.ts";
  const group: string = "predicate/models/core/Block.md";
  const rules: string = contracts + "models.md";
  const answer: string =
    "## @evidence " + rules + "#ports\n\nThe socket faces out.\n\n- satisfied: true\n\n" +
    "## @evidence " + rules + "#travel\n\nThe pin reaches its stop.\n\n- satisfied: true\n\n";
  const first: string = "# " + model + "#Block.part\n\n" + answer;
  const second: string = "# " + model + "#Maker.part\n\n" + answer;
  try {
    write("evidence.config.json", JSON.stringify(await configuration("archetypes")));
    write("AGENTS.md", "# Components\n");
    write(contracts + "catalog.md", "# Catalog\n\n## Roles\n");
    write("predicate/catalog.md", "# AGENTS.md\n\n## @evidence " + contracts +
      "catalog.md#roles\n\nA pin and a room.\n\n- satisfied: true\n");
    write(model, "export namespace Block { export function part(): void {} }\n" +
      "export interface Maker { part(): void; }\n");
    write(layout, "export namespace Zone { export function part(): void {} }\n");
    write("src/models/core/Block.test.ts", "export function helper(): void {}");
    write("src/internal/private.ts", "export function helper(): void {}");
    write(rules, "# Shapes\n\n## Ports\n\n## Travel\n");
    write(contracts + "environments.md", "# Spaces\n\n## Access\n");
    write(group, first + second);
    write("predicate/environments/Zone.md", "# " + layout + "#Zone.part\n\n## @evidence " +
      contracts + "environments.md#access\n\nThe door opens.\n\n- satisfied: true\n");
    const { report, graphInput } = await EvidenceChecker.analyze(config);
    assert.equal(report.exitCode, 0, JSON.stringify(report.diagnostics));
    assert.equal(report.counts.activeClaims, 3);
    const [models, spaces, catalog] = graphInput.claims;
    assert.deepEqual(addresses(dir, models!), [model + "#Block#part", model + "#Maker#part"]);
    assert.deepEqual(addresses(dir, spaces!), [layout + "#Zone#part"]);
    assert.deepEqual(addresses(dir, catalog!), ["AGENTS.md"]);
    assert.deepEqual(addresses(dir, models!.references[0]!), [rules + "#ports", rules + "#travel"]);
    assert.deepEqual(addresses(dir, spaces!.references[0]!), [contracts + "environments.md#access"]);
    assert.deepEqual(addresses(dir, catalog!.references[0]!), [contracts + "catalog.md#roles"]);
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
});
