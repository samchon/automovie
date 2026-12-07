import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { createPackageChecklistClaim } from "./createPackageChecklistClaim";
import type { IPackageChecklistClaimProps } from "./IPackageChecklistClaimProps";

describe("createPackageChecklistClaim", (): void => {
  function claim(
    document: string | string[],
    overrides: Partial<Omit<IPackageChecklistClaimProps, "document">> = {},
  ): IEvidenceClaim {
    return createPackageChecklistClaim({
      name: "work-specific scenes",
      document,
      files: ["screenplay/**/*.md"],
      stage: "evidence",
      symbol: "h2",
      ...overrides,
    });
  }

  test("selects an exact work checklist from the production contract tree", (): void => {
    assert.deepEqual(claim("work\\principles\\dialogue\\rule.md").reference, [
      {
        type: "markdown",
        root: "docs/contracts",
        files: ["work/principles/dialogue/rule.md"],
        symbol: "h2",
        checklist: true,
        noEvidenceExclude: true,
      },
    ]);
    assert.doesNotThrow(() => claim("work/naturalness/dialogue.md"));
  });

  test("refuses a nonexact or repeated address, an obligation, and the discovery carrier", (): void => {
    for (const suffix of [
      "/rule.md",
      "./rule.md",
      "a/../rule.md",
      "a/*.md",
      "a/[1].md",
      "a/rule.md#scope",
      "a/SkiLL.md",
      "readme.txt",
    ])
      assert.throws(() => claim(`work/principles/${suffix}`), /exact work/u);
    assert.throws(
      () => claim(["work/principles/rule.md", "work\\principles\\rule.md"]),
      /same work document twice/u,
    );
    assert.throws(() => claim("work/obligations/duty.md"), /once per duty/u);
    assert.throws(() => claim("work/discovery/results.md"), /built-in discovery/u);
  });

  test("keeps selected checklists in declaration order and attaches one checklist per host unit", (): void => {
    const selected: IEvidenceClaim = claim([
      "work/naturalness/dialogue.md",
      "work/principles/scene.md",
    ]);
    assert.equal(selected.symbol, "h2");
    assert.equal(selected.disabled, false);
    assert.deepEqual(selected.evidenceFiles, ["docs/evidence/construction/units/screenplay/**/*.md"]);
    assert.deepEqual(selected.reference, [
      {
        type: "markdown", root: "docs/contracts", files: ["work/naturalness/dialogue.md"],
        symbol: "h2", checklist: true, noEvidenceExclude: true,
      },
      {
        type: "markdown", root: "docs/contracts", files: ["work/principles/scene.md"],
        symbol: "h2", checklist: true, noEvidenceExclude: true,
      },
    ]);
  });

  test("allows a single file host for a population role and refuses it for principles", (): void => {
    const role: IEvidenceClaim = claim("work/targets/scene.md", {
      symbol: "file", checklist: false, stage: "disabled",
    });
    const completedRole: IEvidenceClaim = claim("work/targets/scene.md", {
      symbol: "file", checklist: false, stage: "complete",
    });
    assert.equal(role.disabled, true);
    assert.deepEqual(completedRole, role);
    assert.equal(role.symbol, "file");
    assert.deepEqual(role.evidenceFiles, ["docs/evidence/construction/files/screenplay/**/*.md"]);
    assert.deepEqual(role.reference, [{
      type: "markdown", root: "docs/contracts", files: ["work/targets/scene.md"],
      symbol: "h2", noEvidenceExclude: true,
    }]);
    assert.throws(() => claim([]), /at least one work document/);
    assert.throws(
      () => claim("work/targets/scene.md", { symbol: ["file", "h2"] }),
      /require one file or H2 host kind/,
    );
    assert.throws(
      () => claim("work/principles/scene.md", { symbol: "file" }),
      /principles require an H2 checklist/,
    );
    assert.throws(
      () => claim("work/principles/scene.md", { checklist: false }),
      /principles require an H2 checklist/,
    );
  });
});
