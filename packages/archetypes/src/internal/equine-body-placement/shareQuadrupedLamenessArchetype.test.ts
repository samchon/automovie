import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shareQuadrupedLamenessArchetype } from "./shareQuadrupedLamenessArchetype";

/** Every limb lands at each whole phase plus its own offset. */
const OFFSETS: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>> = {
  leftFore: 0,
  rightFore: 0.5,
  leftHind: 0.75,
  rightHind: 0.25,
};
const STRIDES: Pick<IQuadrupedStridePlanPlan, "landing" | "latest"> = {
  landing: (limb: AutoMovieArchetypeQuadrupedBody.Limb, index: number): number => index + OFFSETS[limb],
  latest: (limb: AutoMovieArchetypeQuadrupedBody.Limb, phase: number): number => Math.floor(phase - OFFSETS[limb]),
};

describe("shareQuadrupedLamenessArchetype", (): void => {
  test("rises from landing to one at mid-stance and back by sin squared", (): void => {
    assert.ok(nclose(shareQuadrupedLamenessArchetype(STRIDES, 3.5, "rightFore", 0.6), 0, 1e-15));
    assert.ok(nclose(shareQuadrupedLamenessArchetype(STRIDES, 3.8, "rightFore", 0.6), 1, 1e-12));
    assert.ok(nclose(shareQuadrupedLamenessArchetype(STRIDES, 3.65, "rightFore", 0.6), 0.5, 1e-12));
  });

  test("is zero through the swing", (): void => {
    assert.equal(shareQuadrupedLamenessArchetype(STRIDES, 2.7, "leftFore", 0.6), 0);
    assert.equal(shareQuadrupedLamenessArchetype(STRIDES, 2.2, "leftHind", 0.4), 0);
  });
});
