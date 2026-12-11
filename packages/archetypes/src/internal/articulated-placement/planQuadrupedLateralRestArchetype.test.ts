import type { IAutoMovieResult } from "@automovie/interface";

import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import type { AutoMovieArchetypeQuadrupedLateralRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedLateralRestPlan";
import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";
import { planQuadrupedLateralRestArchetype } from "./planQuadrupedLateralRestArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const DOG: Extract<ReturnType<typeof AutoMovieArchetypeDog.create>, IAutoMovieResult.ISuccess<unknown>>["value"] = requireArchetypeFixture(AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE, tempo: 0 }));
const REST: AutoMovieArchetypeQuadrupedRestPlan.IParams = {
  floorY: 0,
  loweringSeconds: 2,
  restingSeconds: 1,
  risingSeconds: 2,
  restPitch: 0,
  windows: {
    body: { startShare: 0, endShare: 1 },
    fore: { startShare: 0, endShare: 1 },
    hind: { startShare: 0, endShare: 1 },
  },
  folded: {
    fore: { thirdDegrees: -120, fourthDegrees: -50, support: "projected" },
    hind: { thirdDegrees: -95, fourthDegrees: 80, support: "projected" },
  },
  parts: [],
  contacts: [],
};
const LATERAL: AutoMovieArchetypeQuadrupedLateralRestPlan.IParams = {
  side: "left",
  turnSeconds: 1,
  holdSeconds: 2,
  offset: 0,
  rollDegrees: 90,
  tuckDegrees: 30,
};

test("refuses a roll clock or an angle outside its domain before it plans the rest", (): void => {
  for (const [name, change] of [
    ["instant turn", { turnSeconds: 0 }],
    ["negative hold", { holdSeconds: -1 }],
    ["negative offset", { offset: -0.01 }],
    ["no roll", { rollDegrees: 0 }],
    ["roll past the back", { rollDegrees: 180.5 }],
    ["negative tuck", { tuckDegrees: -1 }],
    ["tuck to the body", { tuckDegrees: 90 }],
  ] satisfies [string, Partial<AutoMovieArchetypeQuadrupedLateralRestPlan.IParams>][])
    assert.throws(() => planQuadrupedLateralRestArchetype(DOG, REST, { ...LATERAL, ...change }), RangeError, name);
});

test("admits the domain's closed ends: a zero hold and offset, a half-turn roll and no tuck", (): void => {
  // Each boundary passes the domain check, so any refusal names the support instead.
  for (const change of [{ holdSeconds: 0 }, { offset: 0 }, { rollDegrees: 180 }, { tuckDegrees: 0 }])
    try {
      planQuadrupedLateralRestArchetype(DOG, REST, { ...LATERAL, ...change });
    } catch (error) {
      assert.ok(!(error instanceof RangeError && error.message.startsWith("Lateral rest requires an offset")), String(error));
    }
});
