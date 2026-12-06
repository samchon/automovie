import assert from "node:assert/strict";

import { createPackageChecklistClaim } from "./createPackageChecklistClaim";
import { createPackagePopulationContract } from "./createPackagePopulationContract";

/** Verify that both work claim factories preserve canonical addresses and reject inexact ones. */
export function verifyWorkContractAddresses(): void {
  function checklist(document: string | string[]) {
    return createPackageChecklistClaim({
      name: "work-specific scenes",
      document,
      files: ["screenplay/**/*.md"],
      stage: "evidence",
      symbol: "h2",
    });
  }
  function population(document: string) {
    return createPackagePopulationContract({
      document,
      layers: { screenplay: "evidence" },
      narrativeScope: { mode: "complete-work" },
      reason: "account for the commission",
    });
  }

  const rule = checklist("work\\principles\\dialogue\\rule.md");
  assert.deepEqual(rule.reference, [
    {
      type: "markdown",
      root: "docs/contracts",
      files: ["work/principles/dialogue/rule.md"],
      symbol: "h2",
      checklist: true,
      noEvidenceExclude: true,
    },
  ]);
  const [duty] = population("work\\obligations\\dialogue\\duty.md");
  assert.equal(duty?.symbol, "file");
  assert.deepEqual(duty?.reference, {
    type: "markdown",
    root: "docs/contracts",
    files: ["work/obligations/dialogue/duty.md"],
    symbol: "h2",
    uniqueEvidence: true,
    noEvidenceExclude: true,
  });

  for (const suffix of [
    "/rule.md",
    "./rule.md",
    "a/../rule.md",
    "a/*.md",
    "a/[1].md",
    "a/rule.md#scope",
    "a/SkiLL.md",
    "readme.txt",
  ]) {
    assert.throws(() => checklist(`work/principles/${suffix}`), /exact work/);
    assert.throws(() => population(`work/obligations/${suffix}`), /exact work/);
  }
  assert.doesNotThrow(() => checklist("work/naturalness/dialogue.md"));
  assert.throws(
    () => checklist(["work/principles/rule.md", "work\\principles\\rule.md"]),
    /same work document twice/,
  );
  assert.throws(() => checklist("work/obligations/duty.md"), /once per duty/);
  assert.throws(
    () => checklist("work/discovery/results.md"),
    /built-in discovery/,
  );
  assert.throws(() => population("work/principles/rule.md"), /exact work/);
}
