import type { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelDeclaration, IAutoMovieRig, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { exchangeCases } from "./exchangeCases";
import { placeSitter } from "./placeSitter";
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

/** Minimal valid standing/sitting human rig for deterministic harness count guards. */
function fakeHumanRig(height: number = 0.9): Omit<IAutoMovieRig, "location"> {
  const still = { x: 0, y: 0, z: 0, w: 1 } as const;
  return {
    type: "rig",
    id: "human",
    links: [
      { id: "hips", mass: null, solids: [] },
      { id: "leftUpperLeg", mass: null, solids: [] },
      { id: "leftLowerLeg", mass: null, solids: [] },
      { id: "leftFoot", mass: null, solids: [] },
    ],
    joints: [
      { id: "leftUpperLeg", parent: "hips", child: "leftUpperLeg", frame: { position: { x: 0.09, y: -0.05, z: 0 }, rotation: still }, motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -30, most: 120 }, rest: 0 }] } },
      { id: "leftLowerLeg", parent: "leftUpperLeg", child: "leftLowerLeg", frame: { position: { x: 0, y: -0.43, z: 0 }, rotation: still }, motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 150 }, rest: 0 }] } },
      { id: "leftFoot", parent: "leftLowerLeg", child: "leftFoot", frame: { position: { x: 0, y: -0.42, z: 0 }, rotation: still }, motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: -50, most: 40 }, rest: 0 }] } },
    ],
    sites: [
      { id: "seat", on: { type: "link", id: "hips", frame: { position: { x: 0, y: -0.1, z: 0 }, rotation: still } }, surface: { type: "point" } },
    ],
    ends: [
      { id: "leftHeel", from: "hips", site: "seat", rest: { position: { x: 0.09, y: -height, z: 0 }, rotation: still } },
    ],
  };
}

describe("Staged harness performance and count guards", (): void => {
  test("skips full JSON.stringify diagnostics on passing stages and preserves exact JSON diagnostics on forced failures", (): void => {
    let encodes: number = 0;
    const tracked = <T extends object>(value: T): T => ({
      ...value,
      toJSON: (): unknown => {
        encodes++;
        return value;
      },
    });
    const minimalMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "acts",
      digest: "minimal",
      interval: { start: 0, end: 1 },
      curves: [],
      bodies: [],
      orders: [],
      relations: [],
      events: [],
      instants: [],
    };
    const fakeSuccessCompiler = {
      model: {
        product: (_decl: unknown, req: { readonly type: string }) =>
          req.type === "rig"
            ? tracked({ success: true, value: fakeHumanRig(), warnings: [] })
            : tracked({ success: true, value: { root: { frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }, warnings: [] }),
      },
      staging: {
        replace: () => tracked({ success: true, value: null, warnings: [] }),
        compile: () => tracked({ success: true, value: { motion: minimalMotion, report: { statements: [], pairs: [] } }, warnings: [] }),
      },
    } as unknown as AutoMovieCompiler;

    placePerson({ id: "a", person: "f-average", at: { x: 0, y: 0, z: 0 }, compiler: fakeSuccessCompiler });
    placeModel({ declaration: { type: "model", id: "box", parts: [] } as unknown as IAutoMovieModelDeclaration, at: { x: 0, y: 0, z: 0 }, compiler: fakeSuccessCompiler });
    compileActs({ bodies: [], statements: [], compiler: fakeSuccessCompiler });
    drawActs({ bodies: [], statements: [], compiler: fakeSuccessCompiler });
    runStagedCasesBucket.assertPlays([
      { person: "m-large", misses: [], names: [], missed: [tracked({ note: "unused-on-pass" })] },
    ]);
    assert.equal(encodes, 0);

    // Forced failures still emit the exact JSON.stringify diagnostic payload.
    const fakeFailCompiler = {
      model: {
        product: () => tracked({ success: false, value: null, errors: [{ kind: "invalid", reason: "forced-model-fail" }] }),
      },
      staging: {
        replace: () => tracked({ success: false, value: null, errors: [{ kind: "invalid", reason: "forced-replace-fail" }] }),
        compile: () => tracked({ success: false, value: null, errors: [{ kind: "invalid", reason: "forced-compile-fail" }] }),
      },
    } as unknown as AutoMovieCompiler;

    assert.throws(() => placePerson({ id: "a", person: "f-average", at: { x: 0, y: 0, z: 0 }, compiler: fakeFailCompiler }), /forced-model-fail/);
    assert.throws(() => placeModel({ declaration: { type: "model", id: "box", parts: [] } as unknown as IAutoMovieModelDeclaration, at: { x: 0, y: 0, z: 0 }, compiler: fakeFailCompiler }), /forced-model-fail/);
    assert.throws(() => compileActs({ bodies: [], statements: [], compiler: fakeFailCompiler }), /forced-replace-fail/);
    const fakeNullValueCompiler = {
      staging: {
        replace: () => ({ success: true, value: null, warnings: [] }),
        compile: () => tracked({ success: false, value: null, errors: [{ kind: "invalid", reason: "forced-null-motion" }] }),
      },
    } as unknown as AutoMovieCompiler;
    assert.throws(() => drawActs({ bodies: [], statements: [], compiler: fakeNullValueCompiler }), /forced-null-motion/);
    assert.throws(
      () => runStagedCasesBucket.assertPlays([{ person: "m-large", misses: [], names: ["missed/goal"], missed: [tracked({ note: "forced-miss-detail" })] }]),
      /forced-miss-detail/,
    );
    assert.ok(encodes >= 5);
  });

  test("reuses invariant exchange pairs (5 builds, 10 product calls, 5 plays) while running variable pairs across all unlike people (3 builds, 3 plays)", (): void => {
    let productCalls: number = 0;
    const fakeCompiler = {
      model: {
        product: (decl: { readonly massKg?: number }, req: { readonly type: string }) => {
          productCalls++;
          if (req.type === "rig") {
            const height: number = 0.8 + ((decl.massKg ?? 70) - 35) * 0.002;
            return { success: true, value: fakeHumanRig(height), warnings: [] };
          }
          return { success: true, value: { root: { frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } }, warnings: [] };
        },
      },
    } as unknown as AutoMovieCompiler;

    const all: readonly IStagedCase[] = exchangeCases();
    const invariantNames: readonly string[] = [
      "exchange-handshake-m-tall-f-small",
      "exchange-handshake-f-small-f-small",
      "exchange-handshake-m-large-f-small",
      "exchange-handshake-m-long-armed-m-short-armed",
      "exchange-handshake-m-broad-m-narrow",
    ];
    const invariantPairs: readonly IStagedCase[] = invariantNames.map((name) => {
      const found = all.find((one) => one.name === name);
      assert.ok(found !== undefined, `missing ${name}`);
      assert.equal(found.invariant, true, `${name} must be invariant`);
      return found;
    });
    const variablePair: IStagedCase = all.find((one) => one.name === "exchange-handshake-alike")!;
    assert.notEqual(variablePair.invariant, true);

    const runCases = (cases: readonly IStagedCase[], sweepAllPeople: boolean = false) => {
      const staged: Map<string, IStagedCase.IStage> = new Map();
      let builds: number = 0;
      let plays: number = 0;
      const representatives: IStagedCase.PersonName[][] = [];
      const stageOf = (one: IStagedCase, person: IStagedCase.PersonName): IStagedCase.IStage => {
        const key: string = runStagedCasesBucket.stageKey(one, person);
        const kept: IStagedCase.IStage | undefined = staged.get(key);
        if (kept !== undefined) return kept;
        builds++;
        const built: IStagedCase.IStage = one.stage(person);
        staged.set(key, built);
        return built;
      };
      return withStageCompiler(fakeCompiler, () => {
        for (const one of cases) assert.equal(statesOutcome(stageOf(one, UNLIKE_PEOPLE[0]!).statements), true);
        for (const one of cases) {
          const selected = runStagedCasesBucket.selectStages(
            one,
            stageOf,
            runStagedCasesBucket.peopleFor(one, sweepAllPeople),
          );
          plays += selected.length;
          representatives.push(selected.map(([person]) => person));
        }
        return { builds, plays, representatives };
      });
    };

    const invariantResult = runCases(invariantPairs, false);
    assert.equal(invariantResult.builds, 5);
    assert.equal(productCalls, 10);
    assert.equal(invariantResult.plays, 5);
    for (const reps of invariantResult.representatives) {
      assert.deepEqual(reps, [UNLIKE_PEOPLE[UNLIKE_PEOPLE.length - 1]!]);
    }
    // Invariant cases stay single-play even when full people sweeping is enabled.
    const invariantSweepResult = runCases(invariantPairs, true);
    assert.equal(invariantSweepResult.builds, 5);
    assert.equal(invariantSweepResult.plays, 5);

    productCalls = 0;
    const variableResult = runCases([variablePair], false);
    assert.equal(variableResult.builds, 3);
    assert.equal(productCalls, 6);
    assert.equal(variableResult.plays, 3);
    assert.deepEqual(variableResult.representatives, [[...UNLIKE_PEOPLE]]);

    // Non-cross-proportion variable cases play once on the canonical person by default and sweep all unlike people when enabled.
    const standardCase: IStagedCase = all.find((one) => one.invariant !== true && !runStagedCasesBucket.CROSS_PROPORTION_CASES.has(one.name))!;
    assert.ok(standardCase !== undefined, "expected a standard non-cross-proportion exchange case");
    const standardResult = runCases([standardCase], false);
    assert.equal(standardResult.builds, 1);
    assert.equal(standardResult.plays, 1);
    assert.deepEqual(standardResult.representatives, [[UNLIKE_PEOPLE[0]!]]);

    const standardSweepResult = runCases([standardCase], true);
    assert.equal(standardSweepResult.builds, UNLIKE_PEOPLE.length);
    assert.equal(standardSweepResult.plays, UNLIKE_PEOPLE.length);
    assert.deepEqual(standardSweepResult.representatives, [[...UNLIKE_PEOPLE]]);

    // Default unit bucket selection takes one representative per family plus cross-proportion and outcome witnesses independent of family order; playAll takes every case.
    const unitPicked = runStagedCasesBucket.selectBucketCases([["exchange", all]], false);
    assert.ok(unitPicked.includes(all[0]!));
    assert.ok(unitPicked.some(({ name }) => name === "exchange-handshake-alike"));
    assert.ok(unitPicked.some(({ name }) => name === "exchange-handshake-offer-refused"));
    assert.ok(unitPicked.length < all.length);
    const reversedPicked = runStagedCasesBucket.selectBucketCases([["exchange", [...all].reverse()]], false);
    assert.ok(reversedPicked.some(({ name }) => name === "exchange-handshake-alike"));
    assert.ok(reversedPicked.some(({ name }) => name === "exchange-handshake-offer-refused"));
    assert.equal(runStagedCasesBucket.selectBucketCases([["exchange", all]], true).length, all.length);

    // Full case selection implies full variable people sweep unless MOTION_CASE_PEOPLE=one overrides it.
    assert.equal(runStagedCasesBucket.playAllCases({}), false);
    assert.equal(runStagedCasesBucket.sweepAllPeople({}), false);
    assert.equal(runStagedCasesBucket.playAllCases({ MOTION_CASE_PLAY: "all" }), true);
    assert.equal(runStagedCasesBucket.sweepAllPeople({ MOTION_CASE_PLAY: "all" }), true);
    assert.equal(runStagedCasesBucket.playAllCases({ MOTION_CASE_SHARD: "1/16" }), true);
    assert.equal(runStagedCasesBucket.sweepAllPeople({ MOTION_CASE_SHARD: "1/16" }), true);
    assert.equal(runStagedCasesBucket.sweepAllPeople({ MOTION_CASE_PLAY: "all", MOTION_CASE_PEOPLE: "one" }), false);
    assert.equal(runStagedCasesBucket.sweepAllPeople({ MOTION_CASE_PEOPLE: "all" }), true);
  });

  test("placeSitter reads the human rig product once per seated person", (): void => {
    let productCalls: number = 0;
    const fakeCompiler = {
      model: {
        product: (_decl: unknown, req: { readonly type: string }) => {
          productCalls++;
          assert.equal(req.type, "rig");
          return { success: true, value: fakeHumanRig(0.9), warnings: [] };
        },
      },
    } as unknown as AutoMovieCompiler;

    const seated = placeSitter({ id: "a", person: "f-average", on: { x: 0, y: 0.45, z: 0 }, compiler: fakeCompiler });
    assert.equal(productCalls, 1);
    assert.ok(Number.isFinite(seated.height));
    assert.ok((seated.body.start?.values?.length ?? 0) >= 6);
  });

  test("findUnfinished checks every shard declaration without compiling non-played entities or duplicate human rigs", (): void => {
    let rigCalls: number = 0;
    let entityCalls: number = 0;
    const fakeCompiler = {
      model: {
        product: (_decl: unknown, req: { readonly type: string }) => {
          if (req.type === "rig") {
            rigCalls++;
            return { success: true, value: fakeHumanRig(0.95), warnings: [] };
          }
          entityCalls++;
          return {
            success: true,
            value: { root: { frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } },
            warnings: [],
          };
        },
      },
    } as unknown as AutoMovieCompiler;

    const propDecl = { type: "model", id: "prop", parts: [] } as unknown as IAutoMovieModelDeclaration;
    const makeCase = (name: string, withOutcome: boolean): IStagedCase => ({
      name,
      stage: (person) => {
        const a = placePerson({ id: "a", person, at: { x: 0, y: 0, z: 0 } });
        const b = placePerson({ id: "b", person, at: { x: 0, y: 0, z: 1 } });
        const prop = placeModel({ declaration: propDecl, at: { x: 0, y: 0, z: 0.5 } });
        return {
          seconds: 1,
          bodies: [a.body, b.body, prop.body],
          declarations: [a.declaration, b.declaration, prop.declaration],
          statements: withOutcome
            ? [{ type: "condition", id: "ok", required: true, at: { type: "instant", id: "start" }, check: { type: "distance", a: { type: "world" }, b: { type: "world" }, most: 1 } } as unknown as IStagedCase.IStage["statements"][number]]
            : [{ type: "instant", id: "mark", at: { type: "second", second: 0 } }],
        };
      },
    });

    const cases: readonly IStagedCase[] = [
      makeCase("selected-good", true),
      makeCase("unplayed-good", true),
      makeCase("unplayed-missing-outcome", false),
    ];
    const selected: ReadonlySet<string> = new Set(["selected-good"]);
    const staged: Map<string, IStagedCase.IStage> = new Map();
    const stageOf = (one: IStagedCase, person: IStagedCase.PersonName): IStagedCase.IStage => {
      const key: string = runStagedCasesBucket.stageKey(one, person);
      const kept: IStagedCase.IStage | undefined = staged.get(key);
      if (kept !== undefined) return kept;
      const built: IStagedCase.IStage = one.stage(person);
      staged.set(key, built);
      return built;
    };

    const unfinished = withStageCompiler(fakeCompiler, () =>
      runStagedCasesBucket.findUnfinished(cases, selected, stageOf, () => fakeCompiler),
    );
    assert.deepEqual(unfinished, ["unplayed-missing-outcome"]);
    // Only the selected case compiled its entity and stayed in `staged`.
    assert.equal(entityCalls, 1);
    assert.equal(staged.size, 1);
    // Selected case made 2 rig calls (`a` + `b`); both non-played cases reused 1 cached human rig across 4 `placePerson` calls.
    assert.equal(rigCalls, 3);
  });
});
