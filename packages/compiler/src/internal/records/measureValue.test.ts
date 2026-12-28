import assert from "node:assert/strict";
import { test } from "vitest";

import { createDatabase } from "./createDatabase";
import { measureValue } from "./measureValue";
import { ownInput } from "./ownInput";

interface INested {
  next?: INested;
  readonly place: { readonly x: number; readonly y: number };
}

/** Records that lie in each other, the outermost first, and all hold the same place. */
function nest(count: number): readonly [INested, ...INested[]] {
  const place = { x: 1, y: 2 };
  const all: INested[] = Array.from({ length: count }, () => ({ place }));
  all.slice(1).forEach((inner, index) => { all[index]!.next = inner; });
  return all as [INested, ...INested[]];
}

test("a mesh that three parts name is walked and charged once, and stays one mesh", (): void => {
  const db = createDatabase();
  try {
    const count: number = 100;
    let reads: number = 0;
    const mesh = {
      points: Array.from({ length: count }, (_, i) => ({ x: i, y: 1, z: 2 })),
      get name(): string {
        ++reads;
        return "";
      },
    };
    for (const detach of [false, true]) {
      reads = 0;
      const { value, bytes } = measureValue(db.store, { cells: [mesh], parts: [{ mesh }], scene: mesh }, { detach });
      const kept = value as { readonly cells: readonly unknown[]; readonly parts: readonly { readonly mesh: unknown }[]; readonly scene: unknown };
      assert.equal(reads, 1);
      assert.ok(kept.cells[0] === kept.scene && kept.parts[0]!.mesh === kept.scene);
      assert.equal(kept.scene === mesh, !detach);
      // Its name, its list and a reference and three numbers for each point, below seven references to records and lists.
      assert.equal(bytes, 8 * (2 + 4 * count) + 8 * 7);
    }
  } finally {
    db.close();
  }
});

test("a corner that two faces hold stays one corner in the copy of an answer and of an input", (): void => {
  const db = createDatabase();
  try {
    const corner = { x: 1, y: 2, z: 3 };
    const hull = { vertices: [corner], faces: [[corner], [corner]] };
    for (const copy of [measureValue(db.store, hull, { detach: true }).value, ownInput(db.store, hull).key.input]) {
      const { vertices: [one], faces } = copy as typeof hull;
      assert.deepEqual(one, corner);
      assert.notEqual(one, corner);
      assert.ok(faces.every(([other]) => other === one));
    }
  } finally {
    db.close();
  }
});

test("two answers that hold one large list are charged for it together, and a frozen one is not copied", (): void => {
  const db = createDatabase();
  try {
    const { store } = db;
    const points: readonly number[] = Object.freeze(Array.from({ length: 1000 }, (_, i) => i));
    for (const detach of [false, true]) {
      const [one, other] = ["a", "b"].map((name) => measureValue(store, { name, points }, { detach }));
      for (const { value, bytes, owners } of [one!, other!]) {
        assert.equal((value as { readonly points: unknown }).points, points);
        // The record, a name of one character and the reference to the list.
        assert.equal(bytes, 8 + 10 + 8);
        assert.deepEqual([...owners], [[points, 8 * points.length]]);
      }
    }
    // A list that holds a buffer is no owner, or whoever holds it later would lose the buffer.
    const bones: Float64Array = new Float64Array(4);
    const mixed: unknown[] = [...points, bones];
    const { bytes, owners } = measureValue(store, [mixed]);
    assert.deepEqual([bytes, [...owners]], [8 + 8 + 8 * mixed.length, [[bones.buffer, 32]]]);
    const { value } = measureValue(store, { points: [...points] }, { detach: true });
    assert.notEqual((value as { readonly points: unknown }).points, points);
  } finally {
    db.close();
  }
});

test("a part that was measured once is not walked again, and its bytes stay what they were", (): void => {
  const db = createDatabase();
  try {
    const { store } = db;
    for (const count of [20, 40, 1000]) {
      let reads: number = 0;
      const watch = <ItemT extends object>(item: ItemT): ItemT => new Proxy(Object.freeze(item), {
        get(target, name, receiver) {
          if (name !== Symbol.toStringTag) ++reads;
          return Reflect.get(target, name, receiver);
        },
      });
      const corners = watch(Array.from({ length: count }, (_, x) => watch({ x, y: 1 })));
      const heights = watch(Array.from({ length: count }, (_, i) => i));
      const mesh = Object.freeze({ corners, heights });
      const ask = (name: string, detach: boolean = false) => {
        reads = 0;
        const { value, bytes, owners } = measureValue(store, { name, mesh }, { snapshot: true, detach });
        assert.equal((value as { readonly mesh: unknown }).mesh, mesh);
        return { reads, bytes, owners: [...owners] };
      };
      const first = ask("a");
      assert.ok(first.reads >= 4 * count);
      // The lists have three references and one number for each corner. A long one is charged by itself.
      const sizes = [[corners, 24 * count], [heights, 8 * count]] as const;
      const long = sizes.filter(([, size]) => size > 4096);
      const short = sizes.reduce((sum, [, size]) => sum + (size > 4096 ? 0 : size), 0);
      // The outer record, its name, the mesh and the references to both lists.
      assert.deepEqual([first.bytes, first.owners], [8 + 10 + 8 + 16 + short, long]);
      assert.deepEqual(ask("b"), { ...first, reads: 0 });
      // Whoever takes a copy has to look for what is not frozen.
      assert.deepEqual(ask("c", true), { ...first, reads: ask("d", true).reads });
      assert.ok(ask("e", true).reads > 0);
    }
  } finally {
    db.close();
  }
});

test("data that holds itself is refused at every depth, and a part that two hold is not", (): void => {
  const db = createDatabase();
  try {
    const { store } = db;
    for (const depth of [1, 2, 40, 100]) {
      const all = nest(depth);
      // Each record counts itself and its place with two numbers, and the kept value is the one that came.
      const { value, bytes } = measureValue(store, all[0]);
      assert.equal(value, all[0]);
      assert.equal(bytes, depth * 4 * 8);
      for (const back of new Set([0, depth >> 1, depth - 1])) {
        all.at(-1)!.next = all[back]!;
        assert.throws(() => measureValue(store, all[0]), /Recursive compiler data/u, `from ${depth} to ${back}`);
        assert.throws(() => measureValue(store, new Map([["list", [all[0]]]])), /Recursive compiler data/u);
      }
    }
  } finally {
    db.close();
  }
});
