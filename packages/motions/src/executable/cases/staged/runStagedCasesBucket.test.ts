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

  test("distinguishes sparse array holes from dense undefined elements and declines extra/symbol/non-enumerable keys", (): void => {
    const holey: unknown[] = new Array(1);
    const denseUndefined: unknown[] = [undefined];
    const withHole = { ...baseStage(), statements: holey } as unknown as IStagedCase.IStage;
    const withDense = { ...baseStage(), statements: denseUndefined } as unknown as IStagedCase.IStage;
    assert.equal(runStagedCasesBucket.sameStage(withHole, withDense), false);
    assert.equal(runStagedCasesBucket.sameStage(withHole, { ...baseStage(), statements: new Array(1) } as unknown as IStagedCase.IStage), false);

    const extraArray = Object.assign([], { tag: "extra" });
    const withExtraArray = { ...baseStage(), statements: extraArray } as unknown as IStagedCase.IStage;
    assert.equal(runStagedCasesBucket.sameStage({ ...baseStage(), statements: [] }, withExtraArray), false);

    const hidden = { ...baseStage() };
    Object.defineProperty(hidden, "secret", { value: 1, enumerable: false });
    assert.equal(runStagedCasesBucket.sameStage(baseStage(), hidden), false);

    const sym = Symbol("k");
    const withSym = { ...baseStage(), [sym]: 1 } as IStagedCase.IStage;
    assert.equal(runStagedCasesBucket.sameStage(baseStage(), withSym), false);

    // Shared references to sparse arrays or accessor arrays must still be inspected and declined.
    const sharedHole: unknown[] = new Array(1);
    const sharedHoleStage = { ...baseStage(), statements: sharedHole } as unknown as IStagedCase.IStage;
    assert.equal(runStagedCasesBucket.sameStage(sharedHoleStage, sharedHoleStage), false);
    assert.equal(runStagedCasesBucket.sameStage(sharedHoleStage, { ...baseStage(), statements: sharedHole } as unknown as IStagedCase.IStage), false);

    let reads: number = 0;
    const sharedGetterArray: unknown[] = [0];
    Object.defineProperty(sharedGetterArray, 0, { enumerable: true, configurable: true, get: () => ++reads });
    const sharedGetterStage = { ...baseStage(), statements: sharedGetterArray } as unknown as IStagedCase.IStage;
    assert.equal(runStagedCasesBucket.sameStage(sharedGetterStage, sharedGetterStage), false);
    assert.equal(runStagedCasesBucket.sameStage(sharedGetterStage, { ...baseStage(), statements: sharedGetterArray } as unknown as IStagedCase.IStage), false);
    assert.equal(reads, 0);

    // Shared function references (even carrying an accessor) are never plain data and must decline dedup.
    const sharedFn = (): number => 1;
    Object.defineProperty(sharedFn, "tag", { enumerable: true, configurable: true, get: () => ++reads });
    const sharedFnStage = { ...baseStage(), statements: [sharedFn] } as unknown as IStagedCase.IStage;
    assert.equal(runStagedCasesBucket.sameStage(sharedFnStage, sharedFnStage), false);
    assert.equal(runStagedCasesBucket.sameStage(sharedFnStage, { ...baseStage(), statements: [sharedFn] } as unknown as IStagedCase.IStage), false);
    assert.equal(reads, 0);
  });
});
