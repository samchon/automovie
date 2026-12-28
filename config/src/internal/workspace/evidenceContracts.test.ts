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
  clauses: ["Ownership and demand", "Calculation, accuracy and efficiency"],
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
      evidence: claim.evidenceFiles && new EvidenceFileGlob(claim.evidenceFiles),
    }));
    const pages: string[] = name === "archetypes"
      ? ["models", "environments"]
      : ["clauses"];
    assert.deepEqual(
      config.claims.map((claim) => claim.symbol),
      name === "archetypes" ? ["function", "function"] : ["function"],
      name,
    );
    for (const [index, claim] of config.claims.entries()) {
      assert.notEqual(claim.disabled, true);
      assert.equal(claim.severity ?? config.severity ?? "error", "error");
      assert.equal(claim.type, "typescript");
      assert.equal(claim.root, "src");
      const glob = new EvidenceFileGlob(claim.files);
      assert.ok(sources.some((file: string): boolean => glob.matches(file)), claim.name);
      if (name !== "archetypes") assert.equal(claim.evidenceFiles, undefined);
      const refs = [claim.reference].flat();
      assert.equal(refs.length, 1);
      for (const ref of refs) {
        assert.ok(ref.type === "markdown" && ref.symbol === "h2");
        assert.ok(ref.checklist && ref.requireSatisfied && ref.noEvidenceExclude);
        assert.equal(ref.severity ?? "error", "error");
        const page: string = pages[index]!;
        assert.equal(ref.root ?? ".", ".");
        assert.deepEqual(ref.files, [`.agents/skills/contracts/${page}.md`]);
        for (const file of ref.files) {
          const body: string = fs.readFileSync(path.resolve(home, ref.root ?? ".", file), "utf8");
          assert.deepEqual(
            Array.from(body.matchAll(/^## (.+)$/gmu), (match) => match[1]),
            clauses[page],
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
      if (publicFile && name === "archetypes") {
        const mirror: string = "predicate/" + file.replace(/\.[cm]?tsx?$/u, ".md");
        assert.ok(selected[0]!.evidence?.matches(mirror), mirror);
      }
    }
  }
});

test("the checker requires both answers once on each public function and method", async (): Promise<void> => {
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
  const both: string = owner + "\n * " + cost;
  function code(first: string, second: string): string {
    return "export interface Reader {\n/**\n * " + first +
      "\n */\nread(): number;\nlength: number;\n}\n/**\n * " + second +
      "\n */\nexport function edge(reader: Reader): number { return reader.read(); }\n";
  }
  try {
    write("evidence.config.json", JSON.stringify(await configuration("kinematics")));
    const root: string = findWorkspaceRoot(process.cwd());
    write(rules, fs.readFileSync(path.join(root, "packages/kinematics", rules), "utf8"));
    write(source, code(both, both));
    const { report, graphInput, graph } = await EvidenceChecker.analyze(file);
    assert.equal(report.exitCode, 0, JSON.stringify(report.diagnostics));
    assert.equal(report.counts.activeClaims, 1);
    const claim = graphInput.claims[0]!;
    assert.deepEqual(addresses(dir, claim), [source + "#Reader#read", source + "#edge"]);
    assert.deepEqual(addresses(dir, claim.references[0]!), [
      rules + "#calculation-accuracy-and-efficiency",
      rules + "#ownership-and-demand",
    ]);
    assert.equal(graph.claims[0]!.obligations[0]!.edges.length, 4);
    for (const [body, issue] of [
      [code("", both), "graph-checklist-missing"],
      [code(owner, both), "graph-checklist-missing"],
      [code(both, cost), "graph-checklist-missing"],
      [code(both, both + "\n * " + cost), "graph-duplicate-evidence"],
      [code(both.replace("true", "false"), both), "graph-unsatisfied"],
      [code(both, both.replace(cost, cost.replace("true", "false"))), "graph-unsatisfied"],
      [code(both, both.replace(" (satisfied: true)", "")), "graph-missing-satisfaction"],
      [code(both, both.replace("true", "maybe")), "graph-malformed-satisfaction"],
      [code(both.replace("@evidence ", "@evidenceExclude "), both), "graph-forbidden-exclusion"],
      [code(both, both.replace("#ownership-and-demand", "")), "graph-checklist-aggregate"],
    ] as const) {
      write(source, body);
      const broken: IEvidenceCheckReport = await EvidenceChecker.check(file);
      assert.equal(broken.exitCode, 1, JSON.stringify(broken.diagnostics));
      assert.ok(broken.diagnostics.some((entry) => entry.code === issue), JSON.stringify(broken.diagnostics));
    }
    write(source, code(both, both));
    write(rules, "# Missing clauses\n");
    const empty: IEvidenceCheckReport = await EvidenceChecker.check(file);
    assert.equal(empty.exitCode, 1);
    assert.ok(empty.diagnostics.some((entry) => entry.code === "graph-empty-reference"));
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
    assert.equal(report.counts.activeClaims, 2);
    const [models, spaces] = graphInput.claims;
    assert.deepEqual(addresses(dir, models!), [model + "#Block#part", model + "#Maker#part"]);
    assert.deepEqual(addresses(dir, spaces!), [layout + "#Zone#part"]);
    assert.deepEqual(addresses(dir, models!.references[0]!), [rules + "#ports", rules + "#travel"]);
    assert.deepEqual(addresses(dir, spaces!.references[0]!), [contracts + "environments.md#access"]);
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
