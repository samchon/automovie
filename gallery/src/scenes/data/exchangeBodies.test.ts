import assert from "node:assert/strict";
import { test } from "vitest";

import { exchangeBodies } from "./exchangeBodies";

test("each body is exchanged for the other of its pair, and the squared distances sum to the most", () => {
  // On one line 0 with 10 and 4 with 5 give 101; the two other ways to pair give 61 and 41.
  assert.deepEqual(
    [...exchangeBodies(new Map([["a", [0]], ["b", [4]], ["c", [5]], ["d", [10]]]))].sort(),
    [["a", "d"], ["b", "c"], ["c", "b"], ["d", "a"]],
  );
});

test("the two farthest bodies are not paired where that leaves the others nothing to exchange", () => {
  // a and b lie apart by 8, and c and d are alike. Each of the four other distances is 6.
  const exchanged = exchangeBodies(new Map([["a", [0, 0]], ["b", [10, 0]], ["c", [5, 8]], ["d", [5, 8]]]));
  const [one, other] = [exchanged.get("a")!, exchanged.get("b")!];
  assert.deepEqual([one, other].sort(), ["c", "d"]);
  assert.deepEqual([exchanged.get(one), exchanged.get(other)], ["a", "b"]);
});

test("a measure counts by its spread and not by its unit", () => {
  // The same lengths in metres and in millimetres beside the same masses.
  const people: [string, number, number][] = [["a", 1.6, 50], ["b", 1.7, 90], ["c", 1.8, 55], ["d", 1.9, 60]];
  assert.deepEqual(
    exchangeBodies(new Map(people.map(([id, length, mass]) => [id, [length, mass]]))),
    exchangeBodies(new Map(people.map(([id, length, mass]) => [id, [1000 * length, mass]]))),
  );
});

test("a new body needs no entry of its own, and a body left over takes its farthest", () => {
  const exchanged = exchangeBodies(new Map([["a", [0]], ["b", [10]], ["new", [2]]]));
  assert.equal(exchanged.get("new"), "b");
  assert.equal(exchanged.get("a"), "b");
});

test("a measure that all bodies share tells none apart, and a body alone stays", () => {
  assert.equal(exchangeBodies(new Map([["a", [1, 0]], ["b", [1, 3]]])).get("a"), "b");
  assert.equal(exchangeBodies(new Map([["a", [1]]])).size, 0);
});
