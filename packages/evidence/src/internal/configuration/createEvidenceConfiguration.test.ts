import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test, vi } from "vitest";
import { EvidenceChecker, type IEvidenceClaim, type IEvidenceConfig } from "@wrtnlabs/evidence";

import { AutoMovieEvidenceConfig } from "../../config/AutoMovieEvidenceConfig";
import { ProductionWorkflowFixture } from "../test/evidence/ProductionWorkflowFixture";
import { createEvidenceConfiguration } from "./createEvidenceConfiguration";

describe("createEvidenceConfiguration", (): void => {
  test("Select story stages from their declarations and isolate invalid configuration choices", () => {
    ProductionWorkflowFixture.withRoot((location) => {
      const write = ProductionWorkflowFixture.write;
      write(location, "docs/body/screenplay/old.md", "# Old\n");
      write(location, "docs/cuts/dawn.md", "# Dawn\n\n## Sky\n");
      const config = AutoMovieEvidenceConfig.create({
        location,
        engineering: "disabled",
        narrative: {
          mode: "layers",
          layers: [{ name: "panels", root: "docs/cuts", realized: true }],
        },
        development: {
          composition: "evidence",
          catalog: "disabled",
          sources: [{
            name: "panels",
            files: ["src/panels/**/*.ts"],
            cites: [{ layer: "panels", units: "file" }],
          }],
        },
      });
      for (const [name, symbol] of [
        ["scenes", ["h2", "h3"]], ["films", "file"], ["panels", "file"],
      ] as const) {
        const references = config.claims.find((claim) => claim.name === name)?.reference;
        assert.ok(Array.isArray(references));
        assert.deepEqual(references.at(-1), {
          type: "markdown",
          files: ["docs/cuts/**/*.md", "!docs/cuts/**/index.md"],
          symbol,
        });
      }
    });
  });

  test("reports the unreferenced scene in the selected layer by its exact address", async () => {
    const location = ProductionWorkflowFixture.create();
    const write = ProductionWorkflowFixture.write;
    try {
      const scene = "docs/cuts/dawn.md";
      const config = "evidence.config.json";
      write(location, "docs/body/screenplay/old.md", "# Old\n");
      write(location, scene, "# Dawn\n\n## Sky {#sky}\n");
      write(location, config, JSON.stringify(AutoMovieEvidenceConfig.create({
        location,
        engineering: "disabled",
        requireSatisfied: true,
        narrative: {
          mode: "layers",
          layers: [{ name: "panels", root: "docs/cuts", realized: true }],
        },
        development: {
          sources: [{
            name: "cuts",
            files: ["src/cuts/**/*.ts"],
            cites: [{ layer: "panels", units: "file" }],
          }],
        },
      })));
      const checker = new EvidenceChecker(path.join(location, config));
      const { dev, ino } = fs.statSync(path.join(location, scene), { bigint: true });
      const unit = `markdown:file:${dev}:${ino}:file`;
      const host = "src/cuts/dawn.ts";
      for (const count of [8, 16]) {
        const helpers = Array.from({ length: count }, (_, i) => `function helper${i}() {}`).join("\n");
        const body = "export function dawn() {}\n" + helpers;
        write(location, host, `/** @evidence ${scene} Opens the cut. (satisfied: true) */\n${body}`);
        const baseline = await checker.check();
        assert.deepEqual(baseline.diagnostics, []);
        assert.equal(baseline.counts.coveredUnits, 1);
        write(location, host, body);
        const report = await checker.check();
        assert.equal(report.exitCode, 1);
        assert.equal(report.counts.missingUnits, 1);
        assert.equal(report.diagnostics.length, 1);
        const missing = report.diagnostics[0]!;
        assert.deepEqual([missing.claim, missing.reference, missing.code, missing.unitId],
          [0, 0, "graph-missing-acknowledgement", unit]);
      }
    } finally {
      ProductionWorkflowFixture.remove(location);
    }
  });

  test("asks for each optional shared or language checklist once per configuration", () => {
    for (const size of [8, 16]) {
      ProductionWorkflowFixture.withRoot((root) => {
        const layers = Array.from({ length: size }, (_, i) => ({ name: `step${i}` }));
        for (const present of [false, true]) {
          const checklist = "docs/contracts/language/principles/common.md";
          if (present) ProductionWorkflowFixture.write(root, checklist, "# Rules\n\n## Read\n");
          const probe = vi.spyOn(fs, "existsSync");
          try {
            const config = createEvidenceConfiguration({
              location: root,
              narrative: { mode: "layers", layers },
            });
            const checks = probe.mock.calls.filter(([file]) => file === path.join(root, checklist));
            assert.equal(checks.length, 1);
            assert.equal(JSON.stringify(config.claims).includes("language/principles/common.md"), present);
          } finally {
            probe.mockRestore();
          }
        }
      });
    }
  });

  test("establishes screenplay presence without ordering file names", () => {
    for (const size of [8, 16]) {
      ProductionWorkflowFixture.withRoot((root) => {
        for (let i = 0; i < size; ++i)
          ProductionWorkflowFixture.write(root, `docs/body/screenplay/${i}-open.md`, "# Open\n");
        const parse = vi.spyOn(globalThis, "BigInt");
        try {
          const config = createEvidenceConfiguration({
            location: root,
            narrative: { mode: "layers", layers: [{ name: "bible" }] },
          });
          assert.equal(parse.mock.calls.length, 0);
          assert.ok(config.claims.length > 0);
        } finally {
          parse.mockRestore();
        }
      });
    }
  });
  function createProductionRoot(mode: "long" | "short"): string {
    const root: string = ProductionWorkflowFixture.create();
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/work/discovery/results.md",
      "# Results\n",
    );
    ProductionWorkflowFixture.write(
      root,
      "docs/instructions/001-tone.md",
      "# Tone\n\n## Voice {#voice}\n",
    );
    ProductionWorkflowFixture.write(root, "docs/research/index.md", "# Research\n");
    ProductionWorkflowFixture.write(
      root,
      "docs/research/001-study.md",
      "# Study\n\n## Finding {#finding}\n",
    );
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/story/principles/review.md",
      "# Review\n\n## Check {#check}\n",
    );
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/story/obligations/review.md",
      "# Review obligations\n\n## Verdict {#verdict}\n",
    );
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/story/principles/index.md",
      "# Index\n\n## Part {#part}\n",
    );
    ProductionWorkflowFixture.write(
      root,
      "docs/contracts/story/obligations/index.md",
      "# Index obligations\n\n## Order {#order}\n",
    );
    if (mode === "short") {
      ProductionWorkflowFixture.write(
        root,
        "docs/body/brief/sets/room.md",
        "# Room\n\n## Table {#table}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/screenplay/film/001-open.md",
        "# Open\n\n## Start {#start}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/brief/sets/room.md",
        "# Review\n\n## Table {#table}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/screenplay/film/001-open.md",
        "# Review\n\n## Start {#start}\n",
      );
    } else {
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/outline/index.md",
        "# Outline\n\n## Part 1 {#p1}\n\n### Room {#sets--room}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/settings/sets/room.md",
        "# Room\n\n## Table {#table}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/treatments/001-open.md",
        "# Open\n\n## Start {#start}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/scripts/001-part/001-ep.md",
        "# Ep\n\n## Scene 1 {#s1}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/body/screenplay/001-part/001-ep/001-s1.md",
        "# S1\n\n## Beat {#b1}\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/review/draft/settings/sets/room.md",
        "# Review\n\n## Table {#table}\n",
      );
    }
    ProductionWorkflowFixture.write(
      root,
      "src/composition/scenes/catalog/case.ts",
      "export function reviewCase(): void {}\n",
    );
    ProductionWorkflowFixture.write(
      root,
      "src/composition/films/catalog.ts",
      "export function catalogFilm(): void {}\n",
    );
    ProductionWorkflowFixture.write(
      root,
      "docs/acceptance/catalog.md",
      "# Accepted\n",
    );
    return root;
  }

  test("refuses a relative production directory", (): void => {
    for (const location of ["films/scene", "./scene", ""])
      assert.throws(
        () => createEvidenceConfiguration({ location }),
        /Evidence location must be an absolute project directory/u,
        location,
      );
  });

  test("treats complete identically to disabled across narrative, development, and research stages", (): void => {
    const shortRoot: string = createProductionRoot("short");
    const longRoot: string = createProductionRoot("long");
    try {
      const shortDisabled: IEvidenceConfig = createEvidenceConfiguration({
        location: shortRoot,
        narrative: {
          mode: "short",
          construction: { brief: "disabled", screenplay: "disabled" },
        },
        development: {
          entities: "disabled",
          behaviors: "disabled",
          composition: "disabled",
          catalog: "disabled",
        },
        research: "disabled",
      });
      const shortComplete: IEvidenceConfig = createEvidenceConfiguration({
        location: shortRoot,
        narrative: {
          mode: "short",
          construction: { brief: "complete", screenplay: "complete" },
        },
        development: {
          entities: "complete",
          behaviors: "complete",
          composition: "complete",
          catalog: "complete",
        },
        research: "complete",
      });
      assert.deepEqual(shortComplete, shortDisabled);
      assert.equal(
        shortComplete.claims.some(
          (claim: IEvidenceClaim): boolean =>
            (claim.name ?? "").includes("research") ||
            (claim.name ?? "").includes("brief subjects"),
        ),
        false,
      );
      const withCompleteCatalog: IEvidenceConfig = createEvidenceConfiguration({
        location: shortRoot,
        narrative: {
          mode: "short",
          construction: { brief: "complete", screenplay: "complete" },
        },
        development: {
          composition: "evidence",
          catalog: "complete",
        },
        research: "complete",
      });
      assert.equal(
        withCompleteCatalog.claims.some(
          (claim: IEvidenceClaim): boolean => claim.name === "review catalog",
        ),
        false,
      );
      const withAutoCatalog: IEvidenceConfig = createEvidenceConfiguration({
        location: shortRoot,
        narrative: {
          mode: "short",
          construction: { brief: "complete", screenplay: "complete" },
        },
        development: { composition: "evidence" },
        research: "complete",
      });
      assert.equal(
        withAutoCatalog.claims.some(
          (claim: IEvidenceClaim): boolean => claim.name === "review catalog",
        ),
        true,
      );
      const longDisabled: IEvidenceConfig = createEvidenceConfiguration({
        location: longRoot,
        narrative: {
          mode: "long",
          construction: {
            index: "disabled",
            settings: "disabled",
            treatments: "disabled",
            scripts: "disabled",
            screenplay: "disabled",
          },
        },
      });
      const longComplete: IEvidenceConfig = createEvidenceConfiguration({
        location: longRoot,
        narrative: {
          mode: "long",
          construction: {
            index: "complete",
            settings: "complete",
            treatments: "complete",
            scripts: "complete",
            screenplay: "complete",
          },
        },
      });
      assert.deepEqual(longComplete, longDisabled);
      assert.equal(
        longComplete.claims.some(
          (claim: IEvidenceClaim): boolean =>
            (claim.name ?? "").includes("construction review"),
        ),
        false,
      );
    } finally {
      ProductionWorkflowFixture.remove(shortRoot);
      ProductionWorkflowFixture.remove(longRoot);
    }
  });

  test("auto-enables short research, attaches entity-subject claims, and wires narrative mode none", (): void => {
    const shortRoot: string = createProductionRoot("short");
    try {
      const autoShort: IEvidenceConfig = createEvidenceConfiguration({
        location: shortRoot,
        narrative: {
          mode: "short",
          construction: { brief: "complete", screenplay: "complete" },
        },
        development: { entities: "evidence" },
      });
      assert.equal(
        autoShort.claims.some(
          (claim: IEvidenceClaim): boolean => claim.name === "research studies",
        ),
        true,
      );
      assert.equal(
        autoShort.claims.some(
          (claim: IEvidenceClaim): boolean =>
            claim.name === "production entities cite brief subjects",
        ),
        true,
      );
      const fixedNone: IEvidenceConfig = createEvidenceConfiguration({
        location: shortRoot,
        narrative: {
          mode: "none",
          screenplay: "fixed",
          claims: [
            {
              name: "custom narrative claim",
              type: "markdown",
              files: ["docs/body/screenplay/**/*.md"],
              symbol: "file",
              reference: {
                type: "markdown",
                files: ["docs/instructions/*.md"],
                symbol: "h2",
              },
            },
          ],
        },
        development: { composition: "evidence", catalog: "disabled" },
      });
      assert.equal(
        fixedNone.claims.some(
          (claim: IEvidenceClaim): boolean =>
            claim.name === "fixed screenplay sources",
        ),
        true,
      );
      assert.equal(
        fixedNone.claims.some(
          (claim: IEvidenceClaim): boolean =>
            claim.name === "the code realizes every instruction section",
        ),
        true,
      );
      assert.equal(
        fixedNone.claims.some(
          (claim: IEvidenceClaim): boolean =>
            claim.name === "custom narrative claim",
        ),
        true,
      );
    } finally {
      ProductionWorkflowFixture.remove(shortRoot);
    }
  });

  test("keeps earlier complete layer discovery active while a later layer is in evidence", (): void => {
    const root: string = createProductionRoot("short");
    try {
      const handoff: IEvidenceConfig = createEvidenceConfiguration({
        location: root,
        narrative: {
          mode: "short",
          construction: { brief: "complete", screenplay: "evidence" },
        },
        research: "complete",
      });
      assert.equal(
        handoff.claims.find(
          (claim: IEvidenceClaim): boolean =>
            (claim.name ?? "").startsWith("brief H2 units"),
        )?.disabled,
        true,
      );
      assert.equal(
        handoff.claims.find(
          (claim: IEvidenceClaim): boolean =>
            (claim.name ?? "").startsWith("brief construction review"),
        ),
        undefined,
      );
      assert.equal(
        handoff.claims.find(
          (claim: IEvidenceClaim): boolean =>
            (claim.name ?? "").includes("brief work-specific contract"),
        )?.disabled,
        false,
      );
      assert.equal(
        handoff.claims.find(
          (claim: IEvidenceClaim): boolean =>
            (claim.name ?? "").startsWith("screenplay H2 units"),
        )?.disabled,
        false,
      );

      const allComplete: IEvidenceConfig = createEvidenceConfiguration({
        location: root,
        narrative: {
          mode: "short",
          construction: { brief: "complete", screenplay: "complete" },
        },
        research: "complete",
      });
      assert.equal(
        allComplete.claims.find(
          (claim: IEvidenceClaim): boolean =>
            (claim.name ?? "").includes("brief work-specific contract"),
        )?.disabled,
        true,
      );
    } finally {
      ProductionWorkflowFixture.remove(root);
    }
  });

  test("checks layers and sources the production describes, without the fixed routes' folders", (): void => {
    const root: string = ProductionWorkflowFixture.create();
    try {
      const create = (): IEvidenceConfig =>
        createEvidenceConfiguration({
          location: root,
          engineering: "disabled",
          narrative: {
            mode: "layers",
            layers: [
              { name: "bible", root: "docs/story/bible" },
              { name: "storyboard", cites: [{ layer: "bible" }] },
            ],
          },
          development: {
            sources: [
              {
                name: "vehicles",
                files: ["src/vehicles/**/*.ts"],
                cites: [{ layer: "bible", units: "file", except: ["world/**"] }],
              },
            ],
          },
        });
      const states = (): unknown[] =>
        create().claims.map((claim) => [claim.name, claim.disabled ?? false]);
      assert.deepEqual(states(), [
        ["bible cited by storyboard", true],
        ["vehicles", true],
      ]);
      ProductionWorkflowFixture.write(root, "docs/story/bible/world/tide.md", "# Tide\n");
      assert.deepEqual(states(), [
        ["bible cited by storyboard", false],
        ["vehicles", true],
      ]);
      ProductionWorkflowFixture.write(root, "docs/story/bible/vehicles/crane.md", "# Crane\n");
      assert.deepEqual(states(), [
        ["bible cited by storyboard", false],
        ["vehicles", false],
      ]);
      assert.deepEqual(create().claims.at(-1)?.reference, [
        {
          type: "markdown",
          files: [
            "docs/story/bible/**/*.md",
            "!docs/story/bible/**/index.md",
            "!docs/story/bible/world/**",
          ],
          symbol: "file",
        },
      ]);
    } finally {
      ProductionWorkflowFixture.remove(root);
    }
  });

  test("refuses a source that answers nothing or cites a layer without a story", (): void => {
    const root: string = ProductionWorkflowFixture.create();
    try {
      assert.throws(
        () =>
          createEvidenceConfiguration({
            location: root,
            development: { sources: [{ name: "vehicles", files: ["src/**/*.ts"] }] },
          }),
        /vehicles needs a checklist or a story layer/u,
      );
      assert.throws(
        () =>
          createEvidenceConfiguration({
            location: root,
            narrative: { mode: "none" },
            development: {
              sources: [
                { name: "vehicles", files: ["src/**/*.ts"], cites: [{ layer: "settings" }] },
              ],
            },
          }),
        /selects no narrative layers/u,
      );
    } finally {
      ProductionWorkflowFixture.remove(root);
    }
  });

  test("refuses complete on out-of-route layers and non-long outline index", (): void => {
    const shortRoot: string = createProductionRoot("short");
    const longRoot: string = createProductionRoot("long");
    try {
      assert.throws(
        () =>
          createEvidenceConfiguration({
            location: shortRoot,
            narrative: {
              mode: "short",
              construction: { settings: "complete" },
            },
          }),
        /Layers outside the production route must stay disabled/u,
      );
      assert.throws(
        () =>
          createEvidenceConfiguration({
            location: shortRoot,
            narrative: {
              mode: "short",
              construction: { index: "complete" },
            },
          }),
        /Only long productions author a settings outline/u,
      );
      assert.throws(
        () =>
          createEvidenceConfiguration({
            location: longRoot,
            narrative: {
              mode: "long",
              construction: { brief: "complete" },
            },
          }),
        /Layers outside the production route must stay disabled/u,
      );
    } finally {
      ProductionWorkflowFixture.remove(shortRoot);
      ProductionWorkflowFixture.remove(longRoot);
    }
  });
});
