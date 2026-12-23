import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createEngineeringClaims } from "./createEngineeringClaims";

test("selects type, function and test checklists from the reference folder", (): void => {
  const claims: IEvidenceClaim[] = createEngineeringClaims("../workspace/skills");
  assert.deepEqual(
    claims.map((claim) => [claim.name, claim.symbol]),
    [
      ["production types", "type"],
      ["production functions", "function"],
      ["production tests", "function"],
      ["production documentation", ["type", "function"]],
    ],
  );
  assert.deepEqual(claims[2]?.reference, {
    type: "markdown",
    root: "../workspace/skills",
    files: ["contracts/development/common.md", "contracts/development/testing.md"],
    symbol: "h2",
    checklist: true,
  });
});
