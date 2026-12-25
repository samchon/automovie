import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IStagedCase } from "./IStagedCase";
import { runStagedCasesBucket } from "./runStagedCasesBucket";

const baseStage = (): IStagedCase.IStage => ({
  seconds: 1,
  bodies: [],
  declarations: [],
  statements: [{ type: "instant", id: "mark", at: { type: "second", second: 0 } }],
});

describe("Staged case stage equality", (): void => {
  test("matches structurally equal stages across distinct references and key orders", (): void => {
    const a: IStagedCase.IStage = baseStage();
    const b: IStagedCase.IStage = {
      statements: [{ at: { second: 0, type: "second" }, id: "mark", type: "instant" }],
      declarations: [],
      bodies: [],
      seconds: 1,
    };
    assert.equal(runStagedCasesBucket.sameStage(a, b), true);
  });

  test("distinguishes -0 from +0 in top-level and nested numbers", (): void => {
    const pos: IStagedCase.IStage = { ...baseStage(), seconds: 0 };
    const neg: IStagedCase.IStage = { ...baseStage(), seconds: -0 };
    assert.equal(runStagedCasesBucket.sameStage(pos, neg), false);

    const nestedPos: IStagedCase.IStage = {
      ...baseStage(),
      statements: [{ type: "instant", id: "mark", at: { type: "second", second: 0 } }],
    };
    const nestedNeg: IStagedCase.IStage = {
      ...baseStage(),
      statements: [{ type: "instant", id: "mark", at: { type: "second", second: -0 } }],
    };
    assert.equal(runStagedCasesBucket.sameStage(nestedPos, nestedNeg), false);
  });

  test("distinguishes own undefined properties from omitted keys", (): void => {
    const omitted: IStagedCase.IStage = baseStage();
    const explicitTop = { ...baseStage(), misses: undefined } as unknown as IStagedCase.IStage;
    assert.equal(runStagedCasesBucket.sameStage(omitted, explicitTop), false);

    const explicitNested: IStagedCase.IStage = {
      ...baseStage(),
      statements: [{ type: "instant", id: "mark", location: undefined, at: { type: "second", second: 0 } }],
    };
    assert.equal(runStagedCasesBucket.sameStage(omitted, explicitNested), false);
  });
});
