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

  test("declines exotic built-ins, cyclic objects, non-writable array lengths, and typed arrays with extra keys or shadowing constructor getters", (): void => {
    const withValue = (value: unknown): IStagedCase.IStage => ({ ...baseStage(), statements: [value] }) as unknown as IStagedCase.IStage;

    assert.equal(runStagedCasesBucket.sameStage(withValue(new Date(0)), withValue(new Date(1))), false);
    assert.equal(runStagedCasesBucket.sameStage(withValue(new Date(0)), withValue(new Date(0))), false);
    assert.equal(runStagedCasesBucket.sameStage(withValue(new Map([["a", 1]])), withValue(new Map([["a", 1]]))), false);

    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    assert.equal(runStagedCasesBucket.sameStage(withValue(cyclic), withValue(cyclic)), false);

    const frozenLen: unknown[] = [1];
    Object.defineProperty(frozenLen, "length", { writable: false });
    assert.equal(runStagedCasesBucket.sameStage(withValue(frozenLen), withValue([1])), false);
    assert.equal(runStagedCasesBucket.sameStage(withValue(frozenLen), withValue(frozenLen)), false);

    const plainTyped = new Float64Array([1, 2]);
    assert.equal(runStagedCasesBucket.sameStage(withValue(plainTyped), withValue(new Float64Array([1, 2]))), true);
    assert.equal(runStagedCasesBucket.sameStage(withValue(new Float64Array([0])), withValue(new Float64Array([-0]))), false);

    const extraTyped = Object.assign(new Float64Array([1, 2]), { tag: 1 });
    assert.equal(runStagedCasesBucket.sameStage(withValue(extraTyped), withValue(new Float64Array([1, 2]))), false);
    assert.equal(runStagedCasesBucket.sameStage(withValue(extraTyped), withValue(extraTyped)), false);

    let ctorReads: number = 0;
    const getterTyped = new Float64Array([1, 2]);
    Object.defineProperty(getterTyped, "constructor", { enumerable: false, configurable: true, get: () => (++ctorReads, Float64Array) });
    assert.equal(runStagedCasesBucket.sameStage(withValue(getterTyped), withValue(getterTyped)), false);
    assert.equal(ctorReads, 0);

    // Mutated TypedArray prototype with a shadowing getter must be declined by intrinsic brand check.
    let tagReads: number = 0;
    const spoofedTyped = Object.setPrototypeOf(new Uint16Array(1), Uint8Array.prototype);
    Object.defineProperty(spoofedTyped, "tag", { enumerable: true, configurable: true, get: () => ++tagReads });
    assert.equal(runStagedCasesBucket.sameStage(withValue(spoofedTyped), withValue(spoofedTyped)), false);
    assert.equal(tagReads, 0);

    // Exotic internal slots remain declined even after mutating prototype to null.
    const nullDate0 = Object.setPrototypeOf(new Date(0), null);
    const nullDate1 = Object.setPrototypeOf(new Date(1), null);
    assert.equal(runStagedCasesBucket.sameStage(withValue(nullDate0), withValue(nullDate1)), false);
    assert.equal(runStagedCasesBucket.sameStage(withValue(nullDate0), withValue(nullDate0)), false);

    // Deep chain/ring exceeding MAX_DEPTH declines cleanly without overflowing the call stack.
    let deepA: Record<string, unknown> = { leaf: 1 };
    let deepB: Record<string, unknown> = { leaf: 1 };
    const tailA = deepA;
    for (let step: number = 0; step < 200; ++step) {
      deepA = { next: deepA };
      deepB = { next: deepB };
    }
    assert.equal(runStagedCasesBucket.sameStage(withValue(deepA), withValue(deepB)), false);
    tailA.next = deepA;
    assert.equal(runStagedCasesBucket.sameStage(withValue(deepA), withValue(deepA)), false);
  });
});
