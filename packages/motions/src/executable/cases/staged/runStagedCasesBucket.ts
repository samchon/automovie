import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { UNLIKE_PEOPLE } from "../../../internal/test/people/UNLIKE_PEOPLE";
import { playActs } from "../../../internal/test/staging/playActs";
import { statesOutcome } from "../../../internal/test/staging/statesOutcome";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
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
    const cases: readonly IStagedCase[] = await listStagedCases.bucket(bucket, buckets);
    const played: readonly IStagedCase[] = cases.filter((_, index) => index % SHARDS === SHARD - 1);
    const { compiler } = useStageCompiler();
    const staged: Map<string, IStagedCase.IStage> = new Map();

    const stageOf = (one: IStagedCase, person: IStagedCase.PersonName): IStagedCase.IStage => {
      const key: string = `${one.name}\0${person}`;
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
      assert.deepEqual(played.filter((one) => !statesOutcome(stageOf(one, UNLIKE_PEOPLE[0]!).statements)).map(({ name }) => name), []);
    });

    test.each(played.map((one) => [one.name, one] as const))("%s reaches what it states with unlike people", (_, one): void => {
      try {
        // A case that names everybody in it is the same for all of them.
        const unique: [person: IStagedCase.PersonName, stage: IStagedCase.IStage][] = [];
        for (const person of UNLIKE_PEOPLE) {
          const stage: IStagedCase.IStage = stageOf(one, person);
          const existing: number = unique.findIndex(([, kept]) => runStagedCasesBucket.sameStage(kept, stage));
          if (existing >= 0) unique[existing] = [person, stage];
          else unique.push([person, stage]);
        }
        const plays = unique.map(([person, { misses = [], ...acts }]) => {
          const { report } = playActs({ ...acts, compiler: compiler() });
          const missed = report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
          return { person, misses: [...misses].sort(), missed, names: [...new Set(missed.map(({ statement }) => statement.path.join("/")))].sort() };
        });
        assert.deepEqual(
          plays.map(({ person, names }) => ({ person, names })), plays.map(({ person, misses }) => ({ person, names: misses })),
          JSON.stringify(plays.map(({ person, missed }) => ({ person, missed }))),
        );
      } finally {
        for (const person of UNLIKE_PEOPLE) staged.delete(`${one.name}\0${person}`);
      }
    });
  });
}
export namespace runStagedCasesBucket {
  /** Number of static parallel staged-case bucket test files (`stagedCases.01.test.ts` .. `stagedCases.12.test.ts`). */
  export const BUCKETS: number = 12;

  /**
   * Exact structural equality of two compiled case stages, preserving `-0` vs `+0` (`Object.is`),
   * exact own keys via `Reflect.ownKeys`, cycle detection, and strict plain-object / plain-array /
   * canonical-typed-array checks (declining deduplication on exotic objects, subclasses, cycles,
   * sparse holes, non-writable array `length`, extra keys, symbols, non-enumerable keys, or
   * accessors), while checking small fields first to short-circuit without serializing statements.
   */
  export function sameStage(a: IStagedCase.IStage, b: IStagedCase.IStage): boolean {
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
      if (leftDesc !== undefined && !samePlainDescriptor(leftDesc, rightDesc, seenLeft, seenRight)) return false;
    }
    for (const key of leftKeys) {
      if (typeof key === "symbol") return false;
      if (PRIORITY_KEYS.includes(key)) continue;
      if (!samePlainDescriptor(Object.getOwnPropertyDescriptor(a, key), Object.getOwnPropertyDescriptor(b, key), seenLeft, seenRight)) return false;
    }
    return true;
  }
}

const PRIORITY_KEYS: readonly string[] = ["seconds", "misses", "declarations", "bodies", "report", "statements"];

/** Canonical typed-array prototypes mapped to their element byte width (checked without reading `.constructor`). */
const PLAIN_TYPED_ARRAY_PROTOS: ReadonlyMap<object, number> = new Map<object, number>([
  [Int8Array.prototype, 1],
  [Uint8Array.prototype, 1],
  [Uint8ClampedArray.prototype, 1],
  [Int16Array.prototype, 2],
  [Uint16Array.prototype, 2],
  [Int32Array.prototype, 4],
  [Uint32Array.prototype, 4],
  [Float32Array.prototype, 4],
  [Float64Array.prototype, 8],
  [BigInt64Array.prototype, 8],
  [BigUint64Array.prototype, 8],
]);

const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype) as object;
const typedArrayByteLength = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "byteLength")!.get as (this: ArrayBufferView) => number;
const typedArrayByteOffset = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "byteOffset")!.get as (this: ArrayBufferView) => number;
const typedArrayBuffer = Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "buffer")!.get as (this: ArrayBufferView) => ArrayBufferLike;

/** Compare two own data descriptors on a plain object/array, declining deduplication on accessors or non-enumerable keys. */
function samePlainDescriptor(
  left: PropertyDescriptor | undefined,
  right: PropertyDescriptor | undefined,
  seenLeft: Set<object>,
  seenRight: Set<object>,
): boolean {
  if (left === undefined || right === undefined) return false;
  if (!left.enumerable || !right.enumerable) return false;
  if ("get" in left || "set" in left || "get" in right || "set" in right) return false;
  if (left.configurable !== right.configurable || left.writable !== right.writable) return false;
  return sameData(left.value, right.value, seenLeft, seenRight);
}

/** Exact structural equality on acyclic plain data using `Object.is` for primitives and strict prototype/descriptor checks. */
function sameData(a: unknown, b: unknown, seenLeft: Set<object>, seenRight: Set<object>): boolean {
  if (typeof a === "function" || typeof b === "function" || typeof a === "symbol" || typeof b === "symbol") return false;
  if (typeof a !== "object" || a === null || typeof b !== "object" || b === null) return Object.is(a, b);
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
        if (!samePlainDescriptor(Object.getOwnPropertyDescriptor(a, index), Object.getOwnPropertyDescriptor(b, index), seenLeft, seenRight)) return false;
      }
      return true;
    }
    if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
      if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b)) return false;
      const proto: unknown = Object.getPrototypeOf(a);
      const bytesPerElement: number | undefined = typeof proto === "object" && proto !== null ? PLAIN_TYPED_ARRAY_PROTOS.get(proto) : undefined;
      if (bytesPerElement === undefined || Object.getPrototypeOf(b) !== proto) return false;
      const leftBytes: number = typedArrayByteLength.call(a);
      const rightBytes: number = typedArrayByteLength.call(b);
      if (leftBytes !== rightBytes) return false;
      const expectedKeys: number = leftBytes / bytesPerElement;
      if (Reflect.ownKeys(a).length !== expectedKeys || Reflect.ownKeys(b).length !== expectedKeys) return false;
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
      if (!samePlainDescriptor(Object.getOwnPropertyDescriptor(a, key), Object.getOwnPropertyDescriptor(b, key), seenLeft, seenRight)) return false;
    }
    return true;
  } finally {
    seenLeft.delete(a);
    seenRight.delete(b);
  }
}
