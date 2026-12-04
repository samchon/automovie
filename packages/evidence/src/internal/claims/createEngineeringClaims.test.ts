import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test } from "node:test";

import { createEngineeringClaims } from "./createEngineeringClaims";

test("selects type, function and test checklists from the default skills tree", (): void => {
  const claims: IEvidenceClaim[] = createEngineeringClaims();
  assert.deepEqual(claims.map((claim) => [claim.name, claim.symbol]), [
    ["production types", "type"],
    ["production functions", "function"],
    ["production tests", "function"],
    ["production documentation", ["type", "function"]],
  ]);
  assert.deepEqual(claims[2]?.reference, {
    type: "markdown",
    root: ".agents/skills",
    files: ["contracts/development/common.md", "contracts/development/testing.md"],
    symbol: "h2",
    checklist: true,
  });
});

test("joins one shared source checklist and omits disabled documentation", (): void => {
  const claims: IEvidenceClaim[] = createEngineeringClaims({
    common: null,
    design: "contracts/common.md",
    implementation: "contracts/common.md",
    tests: "contracts/tests.md",
    skills: "../workspace/skills",
  });
  assert.deepEqual(claims.map((claim) => [claim.name, claim.symbol, claim.reference]), [
    [
      "production source",
      ["type", "function"],
      {
        type: "markdown",
        root: "../workspace/skills",
        files: ["contracts/common.md"],
        symbol: "h2",
        checklist: true,
      },
    ],
    [
      "production tests",
      "function",
      {
        type: "markdown",
        root: "../workspace/skills",
        files: ["contracts/tests.md"],
        symbol: "h2",
        checklist: true,
      },
    ],
  ]);
});
