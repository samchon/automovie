import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DECLARATION_KINDS } from "../../test/DECLARATION_KINDS";
import { box } from "../../test/box";
import { query } from "../../test/query";
import { read } from "../../test/read";
import { createDatabase } from "../createDatabase";
import { collectionKey } from "./collectionKey";
import { emptyForest } from "./emptyForest";
import { matchesRoot } from "./matchesRoot";
import { samePlainValue } from "./samePlainValue";
import { stage } from "./stage";

const loc = (line: number): IAutoMovieCompilerLocation => ({
  file: "scene.ts",
  line,
  column: 1,
});

const seq = (id: string, name: string, line: number): IAutoMovieSequence => ({
  type: "sequence",
  id,
  name,
  location: loc(line),
  rate: { numerator: 24, denominator: 1 },
  entries: [],
});

/** Wrap a configurable own getter on `target[key]` to count exact invocations. */
function countGetter(target: object, key: string): { readonly count: () => number } {
  const desc = Object.getOwnPropertyDescriptor(target, key);
  assert.ok(desc?.get !== undefined && desc.configurable, `expected configurable getter "${key}"`);
  let calls: number = 0;
  const orig = desc.get;
  Object.defineProperty(target, key, {
    configurable: true,
    enumerable: desc.enumerable,
    get() {
      ++calls;
      return orig.call(this);
    },
  });
  return { count: () => calls };
}

describe("matchesRoot fast-path, lazy field digests, and inputHolds leaf isolation", (): void => {
  test("clean located clones bypass snapshotRoot, content/position hashing, and field hashing on both replace and update", (): void => {
    const initial: readonly IAutoMovieSequence[] = [
      seq("s1", "alpha", 1),
      seq("s2", "beta", 2),
      seq("s3", "gamma", 3),
    ];
    const first = stage(emptyForest(DECLARATION_KINDS, 1), initial, 2);
    assert.ok(first.success);
    const roots = [...first.value.roots.values()];
    const root1 = roots[0]!;
    const root2 = roots[1]!;
    const root3 = roots[2]!;

    // If `stage` fell through to `snapshotRoot` + `unchanged(existing, next)`,
    // `unchanged` would read `existing.content` and every `field.digest`.
    const content1 = countGetter(root1, "content");
    const content2 = countGetter(root2, "content");
    const content3 = countGetter(root3, "content");
    const fieldCounters = [...root1.node.fields.values()].map((f) => countGetter(f, "digest"));

    const clones: readonly IAutoMovieSequence[] = initial.map((one) => ({
      ...one,
      location: { ...one.location! },
      rate: { ...one.rate },
      entries: [...one.entries],
    }));
    assert.equal(matchesRoot(root1, clones[0]!), true);

    const replaced = stage(first.value, clones, 3);
    assert.ok(replaced.success);
    assert.equal(replaced.value, first.value);
    assert.equal(replaced.value.stamp, first.value.stamp);

    const updated = stage(first.value, { update: clones }, 4);
    assert.ok(updated.success);
    assert.equal(updated.value, first.value);
    assert.equal(content1.count(), 0);
    assert.equal(content2.count(), 0);
    assert.equal(content3.count(), 0);
    assert.equal(fieldCounters.reduce((sum, c) => sum + c.count(), 0), 0);

    // Changing one field on one root snapshots only that root, preserves unrelated IField refs,
    // and leaves untouched siblings at 0 content reads.
    const beforeRateField = root1.node.fields.get("rate");
    const edited: readonly IAutoMovieSequence[] = [
      { ...clones[0]!, name: "alpha-2" },
      clones[1]!,
      clones[2]!,
    ];
    assert.equal(matchesRoot(root1, edited[0]!), false);
    const next = stage(first.value, edited, 5);
    assert.ok(next.success);
    assert.notEqual(next.value, first.value);
    const nextRoots = [...next.value.roots.values()];
    assert.equal(nextRoots[0]!.node.fields.get("rate"), beforeRateField);
    assert.equal(nextRoots[1], root2);
    assert.equal(nextRoots[2], root3);
    assert.equal(content2.count(), 0);
    assert.equal(content3.count(), 0);
    // Exercise `samePlainValue` independently from `matchesRoot` (including -0 vs +0).
    assert.equal(samePlainValue(0, -0), false);
    assert.equal(samePlainValue(clones[0]!.rate, edited[0]!.rate), true);
  });

  test("where a declaration stands is compared only when an edit leaves its content, and never digested for it", (): void => {
    const first = stage(emptyForest(DECLARATION_KINDS, 1), [seq("s1", "alpha", 1)], 2);
    assert.ok(first.success);
    const root = [...first.value.roots.values()][0]!;
    const positions = countGetter(root, "positions");
    const { locations } = root;
    let looks: number = 0;
    Object.defineProperty(root, "locations", {
      configurable: true,
      enumerable: true,
      get() {
        ++looks;
        return locations;
      },
    });
    const nodeAfter = (name: string, line: number): typeof root => {
      const next = stage(first.value, { update: [seq("s1", name, line)] }, 3);
      assert.ok(next.success);
      const [made, ...others] = [...next.value.roots.values()];
      assert.ok(made !== undefined && made !== root && others.length === 0);
      return made;
    };
    const edited = nodeAfter("beta", 2);
    // The raw declaration is matched against the root once. Its fields then already differ.
    assert.equal(looks, 1);
    // An equal content alone does not tell that the declaration moved.
    looks = 0;
    const moved = nodeAfter("alpha", 2);
    assert.ok(looks > 1, `${looks} looks at the source positions`);
    assert.equal(positions.count(), 0);
    assert.deepEqual([...moved.node.fields.values()], [...root.node.fields.values()]);
    assert.notEqual(moved.positions, root.positions);
    assert.equal(edited.positions, moved.positions);
  });

  test("alternating shared branches compare each distinct pair once, including a last mismatch", () => {
    for (const depth of [4, 8, 12]) {
      let reads: number = 0;
      let shared: object = { get x() { ++reads; return 0; } };
      let comparisons = 0;
      let data: object = new Proxy({ x: 0 }, {
        ownKeys(target) {
          ++comparisons;
          return Reflect.ownKeys(target);
        },
      });
      const leaf = { x: 0 };
      let a: object = { x: 0 };
      let b: object = leaf;
      for (let i = 0; i < depth; ++i) {
        shared = { left: shared, right: shared };
        data = { left: data, right: data };
        [a, b] = [{ left: a, right: b }, { left: a, right: b }];
      }
      const declare = (payload: object): IAutoMovieSequence => ({ ...seq("s1", "alpha", 1), data: payload } as IAutoMovieSequence);
      const staged = stage(emptyForest(DECLARATION_KINDS, 1), [declare(a)], 2);
      assert.ok(staged.success);
      const root = [...staged.value.roots.values()][0]!;
      assert.ok(matchesRoot(root, declare(data)));
      assert.equal(comparisons, 2);
      assert.ok(!matchesRoot(root, declare(shared)));
      assert.equal(reads, 0);
      reads = 0;
      assert.ok(samePlainValue(shared, a));
      assert.equal(reads, 2);
      leaf.x = -0;
      assert.ok(!samePlainValue(shared, a));
    }
  });

  test("an object that stands at many places is compared once, and one that contains itself never matches", (): void => {
    let reads: number = 0;
    let shared: object = Object.defineProperty({}, "leaf", {
      enumerable: true,
      get: (): number => {
        ++reads;
        return 1;
      },
    });
    // Ten levels that each hold the next one twice name the innermost object 1,024 times.
    let comparisons = 0;
    let data: object = new Proxy({ leaf: 1 }, {
      ownKeys(target) {
        ++comparisons;
        return Reflect.ownKeys(target);
      },
    });
    for (let level: number = 0; level < 10; ++level) {
      shared = { left: shared, right: shared };
      data = { left: data, right: data };
    }
    const declare = (first: unknown, second: unknown) =>
      ({ ...seq("s1", "alpha", 1), first, second }) as unknown as IAutoMovieSequence;
    const staged = stage(emptyForest(DECLARATION_KINDS, 1), [declare(shared, shared)], 2);
    assert.ok(staged.success);
    const root = [...staged.value.roots.values()][0]!;
    reads = 0;
    assert.equal(matchesRoot(root, declare(data, data)), true);
    assert.equal(comparisons, 1);
    assert.equal(matchesRoot(root, declare(shared, shared)), false);
    assert.equal(reads, 0);
    const { first } = root.node.data as unknown as { readonly first: unknown };
    reads = 0;
    assert.equal(samePlainValue(shared, first), true);
    assert.equal(reads, 1);

    const loop: Record<string, unknown> = { left: data };
    loop.right = loop;
    assert.equal(matchesRoot(root, declare(loop, shared)), false);
  });

  test("unlocated inputs defer field hashing until field.digest or root.content is demanded, and cache once computed", (): void => {
    const unlocated: IAutoMovieSequence = {
      type: "sequence",
      id: "u1",
      name: "hello",
      rate: { numerator: 30, denominator: 1 },
      entries: [],
    };
    const staged = stage(emptyForest(DECLARATION_KINDS, 1), [unlocated], 2);
    assert.ok(staged.success);

    const root = [...staged.value.roots.values()][0]!;
    const fieldCounters = new Map(
      [...root.node.fields.entries()].map(([k, f]) => [k, countGetter(f, "digest")]),
    );
    // Zero field digests read during `stage`.
    for (const c of fieldCounters.values()) assert.equal(c.count(), 0);

    const nameField = root.node.fields.get("name")!;
    const d1: string = nameField.digest;
    assert.equal(fieldCounters.get("name")!.count(), 1);
    assert.equal(fieldCounters.get("rate")!.count(), 0);
    assert.equal(nameField.digest, d1);

    // First `root.content` reads each field digest once; repeat `root.content` reads 0 field digests.
    const c1: string = root.content;
    const afterFirst = new Map(
      [...fieldCounters.entries()].map(([k, c]) => [k, c.count()]),
    );
    assert.ok(afterFirst.get("rate")! >= 1);
    assert.equal(root.content, c1);
    for (const [k, c] of fieldCounters) assert.equal(c.count(), afterFirst.get(k));
  });

  test("inputHolds avoids hashing whole fields on presence-only reads and nested leaf checks when a sibling changes", (): void => {
    const db = createDatabase();
    try {
      const modelA: IAutoMovieModelDeclaration = {
        ...box(1),
        id: "shelf",
        parts: [
          { id: "left", mass: 2, shape: { type: "box", width: 1, height: 1, depth: 1 } },
          { id: "right", mass: 5, shape: { type: "box", width: 2, height: 2, depth: 2 } },
        ],
      };
      const hasParts = query(db, "hasParts", (context) =>
        context.member("model", "shelf")?.field("parts") !== undefined,
      );
      const leftWidth = query(db, "leftWidth", (context) => {
        const shape = context.member("model", "shelf")?.child("parts")?.child(0)?.child("shape")?.value;
        return shape?.type === "box" && typeof shape.width === "number" ? shape.width : 0;
      });
      const allPartsCount = query(db, "allPartsCount", (context) =>
        context.member("model", "shelf")?.field("parts")?.value?.length ?? 0,
      );
      assert.ok(db.submit("", [modelA]).success);
      assert.equal(read(db, (context) => hasParts(context, "")), true);
      assert.equal(read(db, (context) => leftWidth(context, "")), 1);
      assert.equal(read(db, (context) => allPartsCount(context, "")), 2);

      // Edit sibling part[1] (leaving part[0] untouched).
      const modelB: IAutoMovieModelDeclaration = {
        ...modelA,
        parts: [
          modelA.parts[0]!,
          { id: "right", mass: 9, shape: { type: "box", width: 4, height: 4, depth: 4 } },
        ],
      };
      assert.ok(db.submit("", { update: [modelB] }).success);

      const updatedPartsField = db
        .snapshot("")!
        .collections.get(collectionKey("model"))!
        .members.get("shelf")!
        .fields.get("parts")!;
      const partsDigestCounter = countGetter(updatedPartsField, "digest");

      // Presence check and nested leaf check must NOT touch whole-field `parts.digest`!
      assert.equal(read(db, (context) => hasParts(context, "")), true);
      assert.equal(read(db, (context) => leftWidth(context, "")), 1);
      assert.equal(partsDigestCounter.count(), 0);

      // Negative control: whole-field value query DOES touch `parts.digest`.
      assert.equal(read(db, (context) => allPartsCount(context, "")), 2);
      assert.ok(partsDigestCounter.count() >= 1);
    } finally {
      db.close();
    }
  });
});
