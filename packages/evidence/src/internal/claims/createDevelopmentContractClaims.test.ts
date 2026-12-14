import assert from "node:assert/strict";
import { test } from "vitest";
import type { IEvidenceClaim } from "@wrtnlabs/evidence";

import { createDevelopmentContractClaims } from "./createDevelopmentContractClaims";

test("selects only configured stages and roots them in the supplied document root", (): void => {
  assert.deepEqual(createDevelopmentContractClaims(), []);
  const claims: IEvidenceClaim[] = createDevelopmentContractClaims({
    entities: "evidence",
    behaviors: "disabled",
    skills: "../shared",
  });
  assert.deepEqual(claims, [{
    name: "entities",
    type: "typescript",
    files: ["src/entities/**/*.ts"],
    symbol: ["type", "function"],
    reference: [{
      type: "markdown",
      root: "../shared",
      files: ["contracts/development/entities.md"],
      symbol: "h2",
      checklist: true,
    }],
  }]);
});

test("changes the evidence unit for a fixed screenplay and checks enabled instructions", (): void => {
  const authored: IEvidenceClaim[] = createDevelopmentContractClaims({
    composition: "evidence",
  });
  const fixed: IEvidenceClaim[] = createDevelopmentContractClaims({
    composition: "evidence",
    fixedScreenplay: true,
    instructions: true,
  });
  const authoredScene = authored.find((claim) => claim.name === "scenes");
  const fixedScene = fixed.find((claim) => claim.name === "scenes");
  const instruction = fixed.find((claim) => claim.name === "the code realizes every instruction section");
  assert.ok(Array.isArray(authoredScene?.reference));
  assert.deepEqual(authoredScene.reference[1], {
    type: "markdown",
    files: ["docs/body/screenplay/**/*.md"],
    symbol: ["h2", "h3"],
  });
  assert.ok(Array.isArray(fixedScene?.reference));
  assert.equal(fixedScene.reference.length, 1);
  assert.deepEqual(
    fixed.find((claim) => claim.name === "fixed screenplay sources")?.reference,
    { type: "markdown", files: ["docs/body/screenplay/**/*.md"], symbol: "file" },
  );
  assert.deepEqual(instruction?.reference, {
    type: "markdown",
    files: ["docs/instructions/*.md"],
    symbol: "h2",
    noEvidenceExclude: true,
  });
});

test("keeps development stages inactive when marked complete", (): void => {
  assert.deepEqual(
    createDevelopmentContractClaims({
      entities: "complete",
      behaviors: "complete",
      composition: "complete",
      catalog: "complete",
      fixedScreenplay: true,
      instructions: true,
    }),
    [],
  );
});
