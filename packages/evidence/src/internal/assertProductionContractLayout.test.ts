import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, test, vi } from "vitest";
import { ProductionWorkflowFixture } from "./test/evidence/ProductionWorkflowFixture";
import { assertProductionContractLayout } from "./assertProductionContractLayout";

describe("assertProductionContractLayout", (): void => {
  test("avoids probing missing story descendants without losing default-only migration checks", () => {
    ProductionWorkflowFixture.withRoot((root) => {
      const story = path.join(root, ".agents/skills/contracts/story");
      const probe = vi.spyOn(fs, "existsSync");
      try {
        assertProductionContractLayout(root);
        assertProductionContractLayout(root, "shared");
        assert.equal(probe.mock.calls.filter(([file]) =>
          String(file).startsWith(story + path.sep)).length, 0);
      } finally {
        probe.mockRestore();
      }
      ProductionWorkflowFixture.mkdir(root, ".agents/skills/contracts/development");
      ProductionWorkflowFixture.mkdir(root, ".agents/skills/contracts/story/principles");
      assert.doesNotThrow(() => assertProductionContractLayout(root, "shared"));
      assert.throws(() => assertProductionContractLayout(root),
        /development -> docs\/contracts\/development, .*story -> docs\/contracts\/story/u);
      ProductionWorkflowFixture.mkdir(root, ".agents/skills/contracts/story/work");
      assert.throws(() => assertProductionContractLayout(root, "shared"), /story\/work/u);
    });
  });

  test("accepts production contracts under docs/contracts/{work,language}", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.write(
        root,
        "docs/contracts/work/principles/tone.md",
        "# Tone\n",
      );
      ProductionWorkflowFixture.write(
        root,
        "docs/contracts/language/principles/korean.md",
        "# Korean\n",
      );
      assert.doesNotThrow(() => assertProductionContractLayout(root));
    });
  });

  test("refuses retired work and language folders under .agents/skills/contracts/story", (): void => {
    ProductionWorkflowFixture.withRoot((root: string): void => {
      ProductionWorkflowFixture.mkdir(
        root,
        ".agents/skills/contracts/story/work",
      );
      ProductionWorkflowFixture.mkdir(
        root,
        ".agents/skills/contracts/story/language",
      );
      assert.throws(
        () => assertProductionContractLayout(root),
        /\.agents\/skills\/contracts\/story\/work -> docs\/contracts\/work, \.agents\/skills\/contracts\/story\/language -> docs\/contracts\/language/u,
      );
    });
  });
});
