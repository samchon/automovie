import assert from "node:assert/strict";
import { test } from "vitest";

import { listHungVertices } from "./listHungVertices";

test("a link carries what hangs on it, alone or with the rest of the body, and an empty slot counts for nothing", (): void => {
  const parentOf: ReadonlyMap<string, string> = new Map([["upper", "trunk"], ["lower", "upper"], ["hand", "lower"]]);
  const skin = {
    joints: ["trunk", "upper", "lower", "hand"], method: "dual-quaternion" as const, influences: 2,
    boneIndices: [0, 3, 0, 1, 1, 2, 2, 3], weights: [1, 0, 0.5, 0.5, 0.4, 0.6, 0.3, 0.7],
  };
  assert.deepEqual(listHungVertices(skin, parentOf, ["upper", "lower"]), [{ alone: [2, 3], shared: [1] }, { alone: [3], shared: [2] }]);
});

test.each([16, 32])("shared rows skip the carriers of %i rigid vertices", (count) => {
  const parents = new Map([["upper", "trunk"], ["lower", "upper"]]);
  const links = ["upper", "lower"];
  const slots = Array.from({ length: 4 * count }, () => 2);
  const weights = slots.map((_, k) => Number(k % 4 === Math.floor(k / 4) % 4));
  // Empty slots, repeated carriers and a child carried entirely by the upper link.
  slots.push(0, 1, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2);
  weights.push(0.5, 0, 0.25, 0.25, 0, 0.5, 0, 0.5, 0, 0, 0, 0);
  const skin = {
    joints: ["trunk", "upper", "lower"], method: "dual-quaternion" as const,
    boneIndices: slots, weights,
  };
  const full = listHungVertices(skin, parents, links);
  let reads = 0;
  const boneIndices = new Proxy(slots, {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key);
    },
  });
  const shared = listHungVertices({ ...skin, boneIndices }, parents, links, "shared");
  assert.equal(reads, 5);
  assert.deepEqual(shared, full.map(({ shared }) => ({ alone: [], shared })));
  assert.deepEqual(shared.map((row) => row.shared), [[count], [count, count + 1]]);
});

test.each([16, 32])("a chain of %i joints looks up each requested carrier once", (size) => {
  const names = Array.from({ length: size }, (_, i) => String(i));
  const parent = new Map(names.slice(1).map((name, i) => [name, names[i]!]));
  let reads = 0;
  const links = new Proxy([...names, "0"], {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const result = listHungVertices({
    joints: names, boneIndices: [size - 1, 0, 0, 0], weights: [1, 0, 0, 0], method: "linear",
  }, parent, links);
  assert.ok(reads <= 2 * links.length);
  assert.deepEqual(result.slice(0, size), names.map(() => ({ alone: [0], shared: [] })));
  assert.deepEqual(result[size], { alone: [], shared: [] });
});
