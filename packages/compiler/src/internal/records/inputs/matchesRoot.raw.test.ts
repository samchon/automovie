import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import vm from "node:vm";
import { describe, test, vi } from "vitest";

import type { DeclarationKinds } from "./DeclarationKinds";
import type { IRoot } from "./IRoot";
import { matchesRoot } from "./matchesRoot";
import { samePlainValue } from "./samePlainValue";
import { snapshotRoot } from "./snapshotRoot";

const KINDS: DeclarationKinds = new Map([["sequence", { rows: { rows: { type: "row" } } }]]);

/** A declaration with a field that its type does not state, as an untyped author can hand one in. */
const declare = (fields: object): IAutoMovieSequence =>
  ({
    type: "sequence",
    id: "one",
    name: "alpha",
    location: { file: "scene.ts", line: 1, column: 1 },
    rate: { numerator: 24, denominator: 1 },
    entries: [],
    ...fields,
  }) as IAutoMovieSequence;

const take = (
  node: IAutoMovieSequence,
): { readonly root: IRoot; readonly errors: readonly [string, readonly (string | number)[]][] } => {
  const errors: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  const root: IRoot = snapshotRoot(KINDS, new Map(), node, [], errors);
  return { root, errors: errors.map(({ kind, segments }) => [kind, segments]) };
};

describe("raw input against a saved root", (): void => {
  test("a Set disguised as an equal record is refused against a saved root as it is alone", (): void => {
    const disguise = (members: object, prototype: object | null, own: object = {}): object =>
      Object.defineProperties(
        Object.setPrototypeOf(members, prototype) as object,
        Object.getOwnPropertyDescriptors(own),
      );
    const cases: readonly { readonly saved: object; readonly set: object }[] = [
      { saved: {}, set: disguise(new Set([1]), null) },
      { saved: { size: 1 }, set: disguise(new Set([1]), Object.prototype, { size: 1 }) },
      { saved: {}, set: disguise(vm.runInNewContext("new Set([1])") as object, null) },
    ];
    for (const [index, { saved, set }] of cases.entries()) {
      const { root, errors } = take(declare({ extra: saved }));
      assert.deepEqual(errors, []);
      assert.deepEqual(take(declare({ extra: set })).errors, [["unsupported", ["extra"]]], `case ${index}`);
      assert.equal(matchesRoot(root, declare({ extra: set })), false, `case ${index}`);
      // A plain record without a prototype is no Set and still matches.
      const bare = Object.assign(Object.create(null) as object, saved);
      assert.equal(matchesRoot(root, declare({ extra: { ...saved } })), true, `case ${index}`);
      assert.equal(matchesRoot(root, declare({ extra: bare })), true, `case ${index}`);
    }
  });

  test("a map or a buffer in a list of named rows is copied whichever realm made it", (): void => {
    for (const source of ["new Map([[1, 2]])", "new Uint8Array([1, 2]).buffer"]) {
      const foreign: unknown = vm.runInNewContext(source);
      const local: unknown = source.startsWith("new Map") ? new Map([[1, 2]]) : Uint8Array.of(1, 2).buffer;
      const [here, there] = [local, foreign].map((row) => take(declare({ rows: [{ id: "first" }, row] })));
      assert.deepEqual(here!.errors, []);
      assert.deepEqual(there!.errors, []);
      assert.equal(here!.root.content, there!.root.content);
      assert.equal((there!.root.node.data as { readonly rows: readonly unknown[] }).rows.length, 2);
    }
  });

  test("two saved values are compared without a slot probe, and an incoming record costs one per kind", async (): Promise<void> => {
    // The modules take the getters when they are loaded, so the counters stand before that.
    const counts: { map: number; buffer: number } = { map: 0, buffer: 0 };
    const originals = [
      { target: Map.prototype, key: "size", name: "map" },
      { target: ArrayBuffer.prototype, key: "byteLength", name: "buffer" },
    ] as const;
    const descriptors = originals.map(({ target, key }) => Object.getOwnPropertyDescriptor(target, key)!);
    vi.resetModules();
    let same: typeof samePlainValue;
    let matches: typeof matchesRoot;
    try {
      for (const [index, { target, key, name }] of originals.entries()) {
        const { get } = descriptors[index]!;
        Object.defineProperty(target, key, {
          ...descriptors[index]!,
          get(): number {
            ++counts[name];
            return get!.call(this) as number;
          },
        });
      }
      ({ samePlainValue: same } = await import("./samePlainValue"));
      ({ matchesRoot: matches } = await import("./matchesRoot"));
    } finally {
      for (const [index, { target, key }] of originals.entries())
        Object.defineProperty(target, key, descriptors[index]!);
    }
    const measure = (run: () => boolean, expected: boolean): { map: number; buffer: number } => {
      counts.map = 0;
      counts.buffer = 0;
      assert.equal(run(), expected);
      return { ...counts };
    };

    const state = (last: number): IAutoMovieSequence =>
      declare({
        extra: {
          list: [{ at: { x: 0, y: 1 } }, { at: { x: 0, y: last } }],
          view: Float64Array.of(1, 2),
        },
      });
    const [one, equal, other] = [2, 2, 3].map((last) => take(state(last)).root);
    assert.deepEqual(measure(() => same(one!.node.data, equal!.node.data), true), { map: 0, buffer: 0 });
    assert.deepEqual(measure(() => same(one!.node.data, other!.node.data), false), { map: 0, buffer: 0 });
    // The root, its rate, the extra field, two rows and two points take one probe of each kind.
    // The view takes one of its buffer, which may be detached, and a list names itself.
    assert.deepEqual(measure(() => matches(one!, state(2)), true), { map: 7, buffer: 8 });
    assert.equal(matches(one!, state(3)), false);
  });
});
