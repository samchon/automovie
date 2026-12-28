import assert from "node:assert/strict";
import { test } from "vitest";

import { countLoftParts } from "./countLoftParts";

type Line = Parameters<typeof countLoftParts>[1][number];

/** A line of this length that bends one way all along, as a circle of that curvature does. */
const arc = (length: number, bend: number): Line =>
  ({ length, bends: [[bend, 0, 0], [bend, 0, 0]], across: [0, 0] });

test("a straight line longer than two details needs two parts however fine the detail", () => {
  for (const detail of [0.499, 0.1, 0.001]) assert.equal(countLoftParts(detail, [arc(1, 0)]), 2);
});

test("sketch points within two details of each other stay whole only where a reading between them keeps its share", () => {
  // With r = 0.707 an even bend of 0.1 has c = 0.0005 and misses by 4.7e-5 of the 5e-4 that a detail of one
  // allows, and one of 0.3 has c = 0.0135 and misses by 1.3e-3.
  assert.equal(countLoftParts(1, [arc(1, 0), arc(1, 0.1), arc(0, 5)]), 1);
  assert.equal(countLoftParts(1, [arc(1, 0), arc(1, 0.3)]), 2);
  assert.equal(countLoftParts(1, [{ ...arc(1, 0.1), across: [0.1, 0.2] }]), 2);
  assert.equal(countLoftParts(1, [arc(1, 0), { length: 1, bends: null, across: [0, 0] }]), 2);
});

test("a bent line has as many parts as keep a reading within its share", () => {
  // k = 0.2 and c = 0.004, so r^3 (0.001 r + 0.004 / 11) must stay below 0.005 * 1e-3 / 2.
  // Four parts have r = 0.177 and miss by 3.0e-6, five have r = 0.141 and miss by 1.4e-6.
  assert.equal(countLoftParts(0.005, [arc(1, 0.2)]), 5);
  assert.equal(countLoftParts(0.005, [arc(1, 0), arc(1, 0.2), arc(0.5, 0.2)]), 5);
});

test("a bend that changes along the line or beside it asks for more parts than an even one", () => {
  const even: number = countLoftParts(0.002, [arc(1, 0.1)]);
  assert.ok(countLoftParts(0.002, [{ ...arc(1, 0), bends: [[0, 0, 0], [0.1, 0, 0]] }]) > even);
  assert.ok(countLoftParts(0.002, [{ ...arc(1, 0), bends: [[0, 0.1, 0], [0, -0.1, 0]] }]) > even);
  assert.ok(countLoftParts(0.002, [{ ...arc(1, 0.1), across: [0.5, 0.1] }]) > even);
});

test("samples stand no closer than two details, and four parts follow a quarter turn", () => {
  assert.equal(countLoftParts(0.3, [arc(1, Math.PI / 2)]), 4);
  assert.equal(countLoftParts(0.05, [arc(1, 5)]), 10);
  // A tip or a shared point tells no bend.
  assert.equal(countLoftParts(0.05, [arc(1, 0), { length: 1, bends: null, across: [0, 0] }]), 10);
  // Lines without a length, where points meet, have no say.
  assert.equal(countLoftParts(0.05, [arc(1, 0), { length: 0, bends: null, across: [0, 0] }]), 2);
});

test("sketch points closer than two details take two parts", () => {
  assert.equal(countLoftParts(0.5, [arc(1, 5)]), 2);
});
