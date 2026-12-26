import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { types } from "node:util";
import { afterAll, describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { playActs } from "../../../internal/test/staging/playActs";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { withStageCompiler } from "../../../internal/test/staging/withStageCompiler";
import type { IStagedCase } from "./IStagedCase";
import { listStagedCases } from "./listStagedCases";

/** The share of the cases that this run plays, as `1/8` in `MOTION_CASE_SHARD`. Absent, all of them. */
const [SHARD = 1, SHARDS = 1]: readonly number[] = (process.env.MOTION_CASE_SHARD ?? "1/1").split("/").map(Number);

/**
 * Register the staged-case Vitest suite for one deterministic parallel bucket of families.
 *
 * Each bucket runs in its own static Vitest test file so workers execute all staged cases in
 * parallel while sharing one lifecycle-owned `AutoMovieCompiler` session per bucket.
 */
export function runStagedCasesBucket(bucket: number, buckets: number = runStagedCasesBucket.BUCKETS): void {
  describe(`Uses of the acts (${bucket + 1}/${buckets})`, async (): Promise<void> => {
    const byFamily = await listStagedCases.bucketByFamily(bucket, buckets);
    const allInShard: readonly IStagedCase[] = byFamily
      .flatMap(([, cases]) => cases)
      .filter((_, index) => index % SHARDS === SHARD - 1);
    const selectedNames: ReadonlySet<string> = new Set(
      runStagedCasesBucket.selectBucketCases(byFamily).map(({ name }) => name),
    );
    const played: readonly IStagedCase[] = allInShard.filter(({ name }) => selectedNames.has(name));
    const { compiler } = useStageCompiler();
    const staged: Map<string, IStagedCase.IStage> = new Map();

    const stageOf = (one: IStagedCase, person: IStagedCase.PersonName): IStagedCase.IStage => {
      const key: string = runStagedCasesBucket.stageKey(one, person);
      const kept: IStagedCase.IStage | undefined = staged.get(key);
      if (kept !== undefined) return kept;
      const built: IStagedCase.IStage = one.stage(person);
      staged.set(key, built);
      return built;
    };

    afterAll((): void => {
      staged.clear();
    });

    test("none is unfinished, without a contact, a goal, a way or a condition", (): void => {
      assert.deepEqual(
        runStagedCasesBucket.findUnfinished(allInShard, selectedNames, stageOf, compiler),
        [],
      );
    });

    test.each(played.map((one) => [one.name, one] as const))("%s reaches what it states", (_, one): void => {
      try {
        const unique = runStagedCasesBucket.selectStages(one, stageOf);
        const plays: readonly runStagedCasesBucket.IPlayedCase[] = unique.map(([person, { misses = [], ...acts }]) => {
          const { report } = playActs({ ...acts, compiler: compiler() });
          const missed = report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
          return { person, misses: [...misses].sort(), missed, names: [...new Set(missed.map(({ statement }) => statement.path.join("/")))].sort() };
        });
        runStagedCasesBucket.assertPlays(plays);
      } finally {
        if (one.invariant === true) staged.delete(one.name);
        else for (const person of UNLIKE_PEOPLE) staged.delete(`${one.name}\0${person}`);
      }
    });
  });
}
export namespace runStagedCasesBucket {
  /** Number of static parallel staged-case bucket test files (`stagedCases.01.test.ts` .. `stagedCases.12.test.ts`). */
  export const BUCKETS: number = 12;

  /**
   * Focused representative proportion-sensitive cases across major physical domains
   * (partner exchange, sitting, throwing, reaching, locomotion, carrying, climbing,
   * object handling, and dressing) that always play across every body in {@link UNLIKE_PEOPLE}.
   *
   * All other variable cases play once on the canonical representative (`UNLIKE_PEOPLE[0]`)
   * in unit runs unless `MOTION_CASE_PLAY=all`, `MOTION_CASE_SHARD`, or `MOTION_CASE_PEOPLE=all`
   * requests the full sweep.
   */
  export const CROSS_PROPORTION_CASES: ReadonlySet<string> = new Set<string>([
    "exchange-handshake-alike",
    "seated-mount-stool",
    "throw-object-underarm",
    "reach-low",
    "locomotion-travel-run",
    "carry-box",
    "climb-ladder-up",
    "handling-pick-up-carried",
    "dress-hat",
  ]);

  /**
   * Distinct outcome and option witnesses (descent, heavy load, partner refusal, cut-before-grip)
   * always included in unit playback independent of family declaration order.
   */
  export const OUTCOME_WITNESS_CASES: ReadonlySet<string> = new Set<string>([
    "climb-ladder-down",
    "carry-box-heavy",
    "exchange-handshake-offer-refused",
    "handling-pick-up-cut-before-grip",
  ]);

  /** Outcome summary of one played person-stage in a staged case. */
  export interface IPlayedCase {
    readonly person: IStagedCase.PersonName;
    readonly misses: readonly string[];
    readonly missed: readonly unknown[];
    readonly names: readonly string[];
  }

  /** Cache key for a staged case and person, collapsing explicitly invariant cases to one entry. */
  export function stageKey(one: IStagedCase, person: IStagedCase.PersonName): string {
    return one.invariant === true ? one.name : `${one.name}\0${person}`;
  }

  /**
   * Check that every case in `allInShard` declares at least one outcome statement without compiling
   * prop/animal/vehicle archetype entities for cases that are not played in the current run.
   *
   * Selected cases reuse `stageOf` (keeping their real compiled stage cached for playback). Non-played
   * cases run under a call-scoped declaration-inspection compiler that caches real human rigs by
   * parameter profile and answers entity root queries directly without compiling archetypes.
   */
  export function findUnfinished(
    allInShard: readonly IStagedCase[],
    selectedNames: ReadonlySet<string>,
    stageOf: (one: IStagedCase, person: IStagedCase.PersonName) => IStagedCase.IStage,
    realCompiler: () => AutoMovieCompiler,
  ): readonly string[] {
    const person: IStagedCase.PersonName = UNLIKE_PEOPLE[0]!;
    const rigCache: Map<string, unknown> = new Map();
    const inspectCompiler = {
      model: {
        product: (
          declaration: Readonly<Record<string, unknown>>,
          request: { readonly type: string },
        ): unknown => {
          if (request.type === "entity") {
            return {
              success: true,
              value: {
                root: {
                  frame: {
                    position: { x: 0, y: 1, z: 0 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
              },
              warnings: [],
            };
          }
          if (request.type === "rig") {
            const key: string = JSON.stringify({ ...declaration, id: "" });
            const kept: unknown = rigCache.get(key);
            if (kept !== undefined) return kept;
            const built: unknown = realCompiler().model.product(
              declaration as Parameters<AutoMovieCompiler["model"]["product"]>[0],
              request as Parameters<AutoMovieCompiler["model"]["product"]>[1],
            );
            rigCache.set(key, built);
            return built;
          }
          return realCompiler().model.product(
            declaration as Parameters<AutoMovieCompiler["model"]["product"]>[0],
            request as Parameters<AutoMovieCompiler["model"]["product"]>[1],
          );
        },
      },
    } as unknown as AutoMovieCompiler;

    const unfinished: string[] = [];
    for (const one of allInShard) {
      const stage: IStagedCase.IStage = selectedNames.has(one.name)
        ? stageOf(one, person)
        : withStageCompiler(inspectCompiler, (): IStagedCase.IStage => one.stage(person));
      if (!statesOutcome(stage.statements)) unfinished.push(one.name);
    }
    return unfinished;
  }

  /** Whether the environment requests playing every case in every family (full sharded sweep). */
  export function playAllCases(env: NodeJS.ProcessEnv = process.env): boolean {
    return env.MOTION_CASE_PLAY === "all" || env.MOTION_CASE_SHARD !== undefined;
  }

  /**
   * Whether the environment requests sweeping every body in {@link UNLIKE_PEOPLE} for variable
   * cases. Full case selection (`MOTION_CASE_PLAY=all` or `MOTION_CASE_SHARD`) implies full
   * people coverage unless `MOTION_CASE_PEOPLE=one` explicitly restricts people.
   */
  export function sweepAllPeople(env: NodeJS.ProcessEnv = process.env): boolean {
    if (env.MOTION_CASE_PEOPLE === "one") return false;
    return env.MOTION_CASE_PEOPLE === "all" || playAllCases(env);
  }

  /**
   * Select which cases from each family in a bucket play through the staging solver.
   *
   * When `playAll` is true (defaulting to {@link playAllCases}), every case in every family is
   * returned. In default unit runs, each family contributes its first case plus every active
   * witness in {@link CROSS_PROPORTION_CASES} and {@link OUTCOME_WITNESS_CASES} independent of
   * family order, while the unfinished-declaration gate still checks every case in the shard.
   */
  export function selectBucketCases(
    byFamily: readonly (readonly [family: string, cases: readonly IStagedCase[]])[],
    playAll: boolean = playAllCases(),
  ): readonly IStagedCase[] {
    if (playAll) return byFamily.flatMap(([, cases]) => cases);
    const selected: IStagedCase[] = [];
    for (const [, cases] of byFamily) {
      if (cases.length === 0) continue;
      const seen: Set<string> = new Set();
      for (const one of cases) {
        if (CROSS_PROPORTION_CASES.has(one.name) || OUTCOME_WITNESS_CASES.has(one.name)) {
          seen.add(one.name);
          selected.push(one);
        }
      }
      const first: IStagedCase = cases[0]!;
      if (!seen.has(first.name)) selected.push(first);
    }
    return selected;
  }

  /**
   * Body representatives to play for `one` in the current run.
   *
   * Explicitly invariant cases play once on the last representative; cross-proportion cases
   * (or all variable cases when {@link sweepAllPeople} is true) sweep {@link UNLIKE_PEOPLE}; all
   * other variable cases play once on the canonical representative (`UNLIKE_PEOPLE[0]`).
   */
  export function peopleFor(
    one: IStagedCase,
    allPeople: boolean = sweepAllPeople(),
  ): readonly IStagedCase.PersonName[] {
    if (one.invariant === true) return [UNLIKE_PEOPLE[UNLIKE_PEOPLE.length - 1]!];
    if (allPeople || CROSS_PROPORTION_CASES.has(one.name)) return UNLIKE_PEOPLE;
    return [UNLIKE_PEOPLE[0]!];
  }

  /**
   * Select the distinct `(person, stage)` entries to play for a case.
   *
   * Single-representative cases reuse one cached construction; multi-person sweeps evaluate
   * every selected representative and deduplicate identical stages via {@link sameStage}.
   */
  export function selectStages(
    one: IStagedCase,
    stageOf: (one: IStagedCase, person: IStagedCase.PersonName) => IStagedCase.IStage,
    people: readonly IStagedCase.PersonName[] = peopleFor(one),
  ): readonly (readonly [person: IStagedCase.PersonName, stage: IStagedCase.IStage])[] {
    if (one.invariant === true) {
      const representative: IStagedCase.PersonName = UNLIKE_PEOPLE[UNLIKE_PEOPLE.length - 1]!;
      return [[representative, stageOf(one, representative)]];
    }
    if (people.length === 1) {
      const representative: IStagedCase.PersonName = people[0]!;
      return [[representative, stageOf(one, representative)]];
    }
    const unique: [person: IStagedCase.PersonName, stage: IStagedCase.IStage][] = [];
    for (const person of people) {
      const stage: IStagedCase.IStage = stageOf(one, person);
      const existing: number = unique.findIndex(([, kept]) => sameStage(kept, stage));
      if (existing >= 0) unique[existing] = [person, stage];
      else unique.push([person, stage]);
    }
    return unique;
  }

  /** Assert played outcomes match expected misses, encoding the full `missed` diagnostic only on failure. */
  export function assertPlays(plays: readonly IPlayedCase[]): void {
    let matches: boolean = true;
    for (const { names, misses } of plays) {
      if (names.length !== misses.length || !names.every((name, index) => name === misses[index])) {
        matches = false;
        break;
      }
    }
    if (!matches) {
      assert.deepEqual(
        plays.map(({ person, names }) => ({ person, names })),
        plays.map(({ person, misses }) => ({ person, names: misses })),
        JSON.stringify(plays.map(({ person, missed }) => ({ person, missed }))),
      );
    }
  }

  /**
   * Exact structural equality of two compiled case stages, preserving `-0` vs `+0` (`Object.is`),
   * exact own keys via `Reflect.ownKeys`, cycle detection, and strict plain-object / plain-array /
   * canonical-typed-array checks (declining deduplication on exotic objects, subclasses, cycles,
   * sparse holes, non-writable array `length`, extra keys, symbols, non-enumerable keys, or
   * accessors), while checking small fields first to short-circuit without serializing statements.
   */
  export function sameStage(a: IStagedCase.IStage, b: IStagedCase.IStage): boolean {
    if (isExoticObject(a) || isExoticObject(b)) return false;
    const proto: unknown = Object.getPrototypeOf(a);
    if (proto !== Object.getPrototypeOf(b) || (proto !== Object.prototype && proto !== null)) return false;
    const leftKeys: readonly (string | symbol)[] = Reflect.ownKeys(a);
    const rightKeys: readonly (string | symbol)[] = Reflect.ownKeys(b);
    if (leftKeys.length !== rightKeys.length) return false;
    const seenLeft: Set<object> = new Set([a]);
    const seenRight: Set<object> = new Set([b]);
    for (const key of PRIORITY_KEYS) {
      const leftDesc: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(a, key);
      const rightDesc: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(b, key);
      if ((leftDesc === undefined) !== (rightDesc === undefined)) return false;
      if (leftDesc !== undefined && !samePlainDescriptor(leftDesc, rightDesc, seenLeft, seenRight, 1)) return false;
    }
    for (const key of leftKeys) {
      if (typeof key === "symbol") return false;
      if (PRIORITY_KEYS.includes(key)) continue;
      if (!samePlainDescriptor(Object.getOwnPropertyDescriptor(a, key), Object.getOwnPropertyDescriptor(b, key), seenLeft, seenRight, 1)) return false;
    }
    return true;
  }
}

const PRIORITY_KEYS: readonly string[] = ["seconds", "misses", "declarations", "bodies", "report", "statements"];
const MAX_DEPTH: number = 64;

/** Canonical typed-array prototypes mapped to their intrinsic `%TypedArray%.prototype[Symbol.toStringTag]` brand. */
const PLAIN_TYPED_ARRAY_PROTOS: ReadonlyMap<object, string> = new Map<object, string>([
  [Int8Array.prototype, "Int8Array"],
  [Uint8Array.prototype, "Uint8Array"],
  [Uint8ClampedArray.prototype, "Uint8ClampedArray"],
  [Int16Array.prototype, "Int16Array"],
  [Uint16Array.prototype, "Uint16Array"],
  [Int32Array.prototype, "Int32Array"],
  [Uint32Array.prototype, "Uint32Array"],
  [Float32Array.prototype, "Float32Array"],
  [Float64Array.prototype, "Float64Array"],
  [BigInt64Array.prototype, "BigInt64Array"],
  [BigUint64Array.prototype, "BigUint64Array"],
]);

const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype) as object;
const typedArrayTag = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, Symbol.toStringTag)!.get as (this: ArrayBufferView) => string | undefined;
const typedArrayLength = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "length")!.get as (this: ArrayBufferView) => number;
const typedArrayByteLength = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "byteLength")!.get as (this: ArrayBufferView) => number;
const typedArrayByteOffset = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "byteOffset")!.get as (this: ArrayBufferView) => number;
const typedArrayBuffer = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "buffer")!.get as (this: ArrayBufferView) => ArrayBufferLike;

/** Whether an object carries exotic internal slots (even if its prototype was mutated to `null` or `Object.prototype`). */
function isExoticObject(value: object): boolean {
  return (
    types.isProxy(value) ||
    types.isDate(value) ||
    types.isRegExp(value) ||
    types.isMap(value) ||
    types.isSet(value) ||
    types.isWeakMap(value) ||
    types.isWeakSet(value) ||
    types.isPromise(value) ||
    types.isBoxedPrimitive(value) ||
    types.isAnyArrayBuffer(value) ||
    types.isDataView(value) ||
    types.isNativeError(value) ||
    types.isArgumentsObject(value) ||
    types.isExternal(value) ||
    types.isModuleNamespaceObject(value)
  );
}

/** Compare two own data descriptors on a plain object/array, declining deduplication on accessors or non-enumerable keys. */
function samePlainDescriptor(
  left: PropertyDescriptor | undefined,
  right: PropertyDescriptor | undefined,
  seenLeft: Set<object>,
  seenRight: Set<object>,
  depth: number,
): boolean {
  if (left === undefined || right === undefined) return false;
  if (!left.enumerable || !right.enumerable) return false;
  if ("get" in left || "set" in left || "get" in right || "set" in right) return false;
  if (left.configurable !== right.configurable || left.writable !== right.writable) return false;
  return sameData(left.value, right.value, seenLeft, seenRight, depth);
}

/** Exact structural equality on acyclic bounded-depth plain data using `Object.is` for primitives and strict slot/descriptor checks. */
function sameData(a: unknown, b: unknown, seenLeft: Set<object>, seenRight: Set<object>, depth: number): boolean {
  if (depth > MAX_DEPTH) return false;
  if (typeof a === "function" || typeof b === "function" || typeof a === "symbol" || typeof b === "symbol") return false;
  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null) return Object.is(a, b);
  if (isExoticObject(a) || isExoticObject(b)) return false;
  if (seenLeft.has(a) || seenRight.has(b)) return false;
  seenLeft.add(a);
  seenRight.add(b);
  try {
    if (Array.isArray(a) || Array.isArray(b)) {
      if (!Array.isArray(a) || !Array.isArray(b)) return false;
      if (Object.getPrototypeOf(a) !== Array.prototype || Object.getPrototypeOf(b) !== Array.prototype) return false;
      const leftLen: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(a, "length");
      const rightLen: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(b, "length");
      if (leftLen?.writable !== true || rightLen?.writable !== true || leftLen.value !== rightLen.value) return false;
      const length: number = leftLen.value as number;
      const leftKeys: readonly (string | symbol)[] = Reflect.ownKeys(a);
      const rightKeys: readonly (string | symbol)[] = Reflect.ownKeys(b);
      // Decline deduplication on sparse arrays, extra own array keys, or symbol keys.
      if (leftKeys.length !== length + 1 || rightKeys.length !== length + 1) return false;
      for (let index: number = 0; index < length; ++index) {
        if (!samePlainDescriptor(Object.getOwnPropertyDescriptor(a, index), Object.getOwnPropertyDescriptor(b, index), seenLeft, seenRight, depth + 1)) return false;
      }
      return true;
    }
    if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
      if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b)) return false;
      const proto: unknown = Object.getPrototypeOf(a);
      const expectedTag: string | undefined = typeof proto === "object" && proto !== null ? PLAIN_TYPED_ARRAY_PROTOS.get(proto) : undefined;
      if (expectedTag === undefined || Object.getPrototypeOf(b) !== proto) return false;
      if (typedArrayTag.call(a) !== expectedTag || typedArrayTag.call(b) !== expectedTag) return false;
      const leftLen: number = typedArrayLength.call(a);
      const rightLen: number = typedArrayLength.call(b);
      if (leftLen !== rightLen) return false;
      const leftKeys: readonly (string | symbol)[] = Reflect.ownKeys(a);
      const rightKeys: readonly (string | symbol)[] = Reflect.ownKeys(b);
      if (leftKeys.length !== leftLen || rightKeys.length !== rightLen) return false;
      for (let index: number = 0; index < leftLen; ++index) {
        const expectedKey: string = String(index);
        if (leftKeys[index] !== expectedKey || rightKeys[index] !== expectedKey) return false;
      }
      const leftBytes: number = typedArrayByteLength.call(a);
      const rightBytes: number = typedArrayByteLength.call(b);
      if (leftBytes !== rightBytes) return false;
      const left = new Uint8Array(typedArrayBuffer.call(a), typedArrayByteOffset.call(a), leftBytes);
      const right = new Uint8Array(typedArrayBuffer.call(b), typedArrayByteOffset.call(b), rightBytes);
      for (let index: number = 0; index < left.length; ++index)
        if (left[index] !== right[index]) return false;
      return true;
    }
    const proto: unknown = Object.getPrototypeOf(a);
    if (proto !== Object.getPrototypeOf(b) || (proto !== Object.prototype && proto !== null)) return false;
    const leftKeys: readonly (string | symbol)[] = Reflect.ownKeys(a);
    const rightKeys: readonly (string | symbol)[] = Reflect.ownKeys(b);
    if (leftKeys.length !== rightKeys.length) return false;
    for (const key of leftKeys) {
      if (typeof key === "symbol") return false;
      if (!samePlainDescriptor(Object.getOwnPropertyDescriptor(a, key), Object.getOwnPropertyDescriptor(b, key), seenLeft, seenRight, depth + 1)) return false;
    }
    return true;
  } finally {
    seenLeft.delete(a);
    seenRight.delete(b);
  }
}
