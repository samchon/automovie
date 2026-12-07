import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { createPackagePopulationContract } from "./createPackagePopulationContract";
import type { IPackagePopulationContractProps } from "./IPackagePopulationContractProps";

describe("createPackagePopulationContract", (): void => {
  function claim(
    document: string,
    overrides: Partial<Omit<IPackagePopulationContractProps, "document">> = {},
  ): IEvidenceClaim[] {
    return createPackagePopulationContract({
      document,
      layers: { screenplay: "evidence" },
      narrativeScope: { mode: "complete-work" },
      reason: "account for the commission",
      ...overrides,
    });
  }

  test("requires a single file answer for an exact work obligation", (): void => {
    const duties: IEvidenceClaim[] = claim(
      "work\\obligations\\dialogue\\duty.md",
    );
    assert.equal(duties.length, 1);
    assert.equal(duties[0]?.symbol, "file");
    assert.deepEqual(duties[0]?.reference, {
      type: "markdown",
      root: "docs/contracts",
      files: ["work/obligations/dialogue/duty.md"],
      symbol: "h2",
      uniqueEvidence: true,
      noEvidenceExclude: true,
    });
  });

  test("refuses other work families and inexact obligation paths", (): void => {
    assert.throws(() => claim("work/principles/rule.md"), /exact work/u);
    for (const suffix of [
      "/duty.md",
      "./duty.md",
      "a/../duty.md",
      "a/*.md",
      "a/[1].md",
      "a/duty.md#scope",
      "a/SkiLL.md",
      "readme.txt",
    ])
      assert.throws(() => claim(`work/obligations/${suffix}`), /exact work/u);
  });

  test("creates one obligation per owning layer and defers it only in the pilot", (): void => {
    const document: string = "work/obligations/scene.md";
    const complete: IEvidenceClaim[] = claim(document, {
      layers: { screenplay: "evidence", scripts: "disabled", treatments: "complete" },
    });
    assert.deepEqual(complete.map((entry) => [entry.name, entry.disabled, entry.files]), [
      [
        "screenplay documents account for the commission",
        false,
        ["screenplay/*/???-*.md", "screenplay/*/*/???-*.md"],
      ],
      ["scripts documents account for the commission", true, ["scripts/*/???-*.md"]],
      ["treatments documents account for the commission", true, ["treatments/???-*.md"]],
    ]);
    const pilot: IEvidenceClaim[] = claim(document, {
      narrativeScope: { mode: "first-part-pilot", part: "001-arrival" },
      inapplicable: true,
    });
    assert.equal(pilot[0]?.disabled, true);
    assert.deepEqual(pilot[0]?.files, ["screenplay/001-arrival/*/???-*.md"]);
    assert.deepEqual(pilot[0]?.evidenceFiles, [
      "docs/evidence/construction/files/screenplay/001-arrival/*/???-*.md",
    ]);
    assert.throws(() => claim(document, { layers: {} }), /at least one owning layer/);
    assert.throws(
      () => claim(document, { inapplicable: true }),
      /inapplicable only while a first-part pilot/,
    );
  });
});
