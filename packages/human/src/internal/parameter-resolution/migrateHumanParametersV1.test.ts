import type { IAutoMovieHumanError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { migrateHumanParametersV1 } from "./migrateHumanParametersV1";

test("only observations within the old domain can saturate the new population", () => {
  const findings: IAutoMovieHumanError[] = [];
  const skin = { freckles: { density: 40 }, moles: { count: 201 }, acne: { density: -0.7 } };
  const migrated = migrateHumanParametersV1({ appearance: { skin } }, findings);
  // A count of 201 is below the new 400 but was never a valid count in version 1.
  assert.deepEqual(migrated, { appearance: { skin: { marks: {
    freckle: { amount: 1 }, mole: { amount: 201 / 200 }, blemish: { amount: -1 },
  } } } });
  assert.deepEqual(findings.map(({ kind, path, value, reason }) => ({ kind, path, value, reason })), [{
    kind: "measurement", path: "$.parameters.appearance.skin.freckles.density", value: 40,
    reason: "Version 1 freckles.density (40) exceeds the version 2 full freckle population (14) and was saturated to amount 1.",
  }]);
});

test("a current mark takes precedence without a finding on the older observation", () => {
  const findings: IAutoMovieHumanError[] = [];
  const marks = { freckle: { amount: 0.25 } };
  const skin = { marks, freckles: { density: 40 } };
  assert.deepEqual(migrateHumanParametersV1({ appearance: { skin } }, findings), { appearance: { skin: { marks } } });
  assert.deepEqual(findings, []);
});
