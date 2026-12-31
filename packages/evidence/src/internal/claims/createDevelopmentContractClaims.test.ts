import { EvidenceChecker, type IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { test } from "vitest";

import { AutoMovieEvidenceConfig } from "../../config/AutoMovieEvidenceConfig";
import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import { createDevelopmentContractClaims } from "./createDevelopmentContractClaims";

type Props = Parameters<typeof createDevelopmentContractClaims>[0];

const create = (props: Partial<Props>): IEvidenceClaim[] =>
  createDevelopmentContractClaims({
    stages: {},
    sources: [],
    root: "docs",
    fixedScreenplay: false,
    instructions: false,
    ...props,
  });

test("selects only stages in evidence and roots their checklists in the reference folder", (): void => {
  assert.deepEqual(create({}), []);
  assert.deepEqual(
    create({
      stages: {
        entities: "complete",
        behaviors: "complete",
        composition: "complete",
        catalog: "complete",
      },
      fixedScreenplay: true,
      instructions: true,
    }),
    [],
  );
  assert.deepEqual(
    create({
      stages: { entities: "evidence", behaviors: "disabled" },
      root: "../shared",
    }),
    [
      {
        name: "entities",
        type: "typescript",
        files: ["src/entities/**/*.ts"],
        symbol: ["type", "function"],
        reference: [
          {
            type: "markdown",
            root: "../shared",
            files: ["contracts/development/entities.md"],
            symbol: "h2",
            checklist: true,
          },
        ],
      },
    ],
  );
});

test("checks a kind of source the production describes", (): void => {
  assert.deepEqual(
    create({
      sources: [
        {
          name: "vehicles",
          files: ["src/vehicles/**/*.ts"],
          symbol: ["type"],
          checklists: ["contracts/development/vehicles.md"],
          cites: [{ type: "markdown", files: ["docs/body/settings/**/*.md"], symbol: "file" }],
        },
      ],
    }),
    [
      {
        name: "vehicles",
        type: "typescript",
        files: ["src/vehicles/**/*.ts"],
        symbol: ["type"],
        reference: [
          {
            type: "markdown",
            root: "docs",
            files: ["contracts/development/vehicles.md"],
            symbol: "h2",
            checklist: true,
          },
          { type: "markdown", files: ["docs/body/settings/**/*.md"], symbol: "file" },
        ],
      },
    ],
  );
});

test("changes the evidence unit for a fixed screenplay and checks enabled instructions", (): void => {
  const references = (claims: IEvidenceClaim[], name: string): unknown =>
    claims.find((claim) => claim.name === name)?.reference;
  const authored: unknown = references(
    create({ stages: { composition: "evidence" } }),
    "scenes",
  );
  assert.ok(Array.isArray(authored));
  assert.deepEqual(authored[1], {
    type: "markdown",
    files: ["docs/body/screenplay/**/*.md"],
    symbol: ["h2", "h3"],
  });
  const fixed: IEvidenceClaim[] = create({
    stages: { composition: "evidence" },
    fixedScreenplay: true,
    instructions: true,
  });
  const scenes: unknown = references(fixed, "scenes");
  assert.ok(Array.isArray(scenes));
  assert.equal(scenes.length, 1);
  assert.deepEqual(references(fixed, "fixed screenplay sources"), {
    type: "markdown",
    files: ["docs/body/screenplay/**/*.md"],
    symbol: "file",
  });
  assert.deepEqual(references(fixed, "the code realizes every instruction section"), {
    type: "markdown",
    files: ["docs/instructions/*.md"],
    symbol: "h2",
    noEvidenceExclude: true,
  });
});

test("Require exact claim and reference identities for individual evidence mutations", async () => {
  const root = ProductionWorkflowFixture.create();
  const write = ProductionWorkflowFixture.write;
  const file = "src/entities/Bridge.ts";
  const rules = "contracts/development/entities.md";
  const config = "evidence.config.json";
  const citation = `@evidence ${rules}#span Holds. (satisfied: true)`;
  const body = "export function bridge() { return 1; }";
  const valid = `/** ${citation} */\n${body}`;
  try {
    write(root, "docs/" + rules, "# Rules\n\n## Span {#span}\n");
    write(root, config, JSON.stringify(AutoMovieEvidenceConfig.create({
      location: root, engineering: "disabled", requireSatisfied: true,
      development: { entities: "evidence" },
    })));
    const checker = new EvidenceChecker(ProductionWorkflowFixture.join(root, config));
    const outcomes = [];
    write(root, file, valid);
    const { dev, ino } = statSync(ProductionWorkflowFixture.join(root, file), { bigint: true });
    const prefix = `typescript:file:${dev}:${ino}`;
    const comment = prefix + ":comment:0";
    const missing = (name: string) =>
      ["graph-checklist-missing", 0, 0, prefix + ':function:["' + name + '"]'];
    for (const [name, source] of [
      ["baseline", valid],
      ["missing", body],
      ["false", valid.replace("true", "false")],
      ["malformed", valid.replace("true", "maybe")],
      ["duplicate", valid.replace(citation, citation + "\n * " + citation)],
      ["excluded", valid.replace(citation, `@evidenceExclude ${rules}#span Unused.`)],
      ["missing owner", "function bridge() { return 1; }"],
      ["stale", valid.replace("#span", "#gap")],
      ["new host", valid + "\nexport function pier() {}"],
      ["same slug", valid.replace("Holds.", "Spans the river.")],
      ["implementation", valid.replace("return 1", "return 2")],
      ["helper", valid + "\nfunction span() {}"],
    ] as const) {
      write(root, file, source);
      const report = await checker.check();
      assert.equal(report.claims.length, 1);
      const claim = report.claims[0]!;
      assert.equal(claim.name, "entities");
      assert.deepEqual(claim.obligations.map((item) =>
        [item.claim, item.reference, item.units]), [[0, 0, 1]]);
      outcomes.push([name, report.exitCode, report.diagnostics.map((item) =>
        [item.code, item.claim, item.reference, item.unitId ?? item.hostId])]);
    }
    // The checklist admits exclusions and only binds exported declarations.
    assert.deepEqual(outcomes, [
      ["baseline", 0, []],
      ["missing", 1, [missing("bridge")]],
      ["false", 1, [["graph-unsatisfied", 0, 0, comment]]],
      ["malformed", 1, [["graph-malformed-satisfaction", 0, 0, comment]]],
      ["duplicate", 1, [["graph-duplicate-evidence", 0, 0, comment]]],
      ["excluded", 0, []],
      ["missing owner", 0, []],
      ["stale", 1, [["target-missing-member", 0, 0, comment], missing("bridge")]],
      ["new host", 1, [missing("pier")]],
      ["same slug", 0, []],
      ["implementation", 0, []],
      ["helper", 0, []],
    ]);
  } finally {
    ProductionWorkflowFixture.remove(root);
  }
});
