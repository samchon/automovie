import type { IAutoMovieLoftContract } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { DEFAULT_HUMANOID_ROM } from "../../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { diagnoseHumanPosture } from "./diagnoseHumanPosture";
import { resolveHumanPosture } from "./resolveHumanPosture";

test("each named posture can be taken by its joints", (): void => {
  for (const base of ["a", "t", "anatomical"] as const)
    assert.deepEqual(diagnoseHumanPosture(resolveHumanPosture({ base })), []);
});

test("legs that stand wider than the hip opens give one finding with the range", (): void => {
  const { max } = DEFAULT_HUMANOID_ROM.leftUpperLeg!.abduction!;
  assert.deepEqual(diagnoseHumanPosture(resolveHumanPosture({ hipAbduction: max })), []);
  const [finding, ...others]: IAutoMovieLoftContract.IDiagnostic[] =
    diagnoseHumanPosture(resolveHumanPosture({ hipAbduction: max + 1 }));
  assert.equal(others.length, 0);
  assert.match(finding!.detail, new RegExp(`hipAbduction: ${max + 1} .* to ${max}$`, "u"));
});

test("a finger bent past its last joint is named by its own angle", (): void => {
  const index = { spread: 0, flexion: 0, pip: 0, dip: 170 };
  const found: IAutoMovieLoftContract.IDiagnostic[] =
    diagnoseHumanPosture(resolveHumanPosture({ base: "t", fingers: { index } }));
  assert.equal(found.length, 1);
  assert.match(found[0]!.detail, /fingers\.index\.dip/u);
});
