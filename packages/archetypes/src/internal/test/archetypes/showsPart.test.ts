import assert from "node:assert/strict";
import { test } from "vitest";

import { showsPart } from "./showsPart";

test("distinguishes the published copies of a reflected row from similar names", () => {
  const row = {
    parts: ["post"],
    course: { type: "places", places: [{ part: null }, { part: null }] },
  } as const;
  const mirrors = [{ id: "sides", pairs: { post: "mate" } }];
  const model = { repeats: [row], mirrors };
  for (const id of ["post-0", "post-1"]) assert.ok(showsPart(model, "post", id));
  for (const id of ["post-2", "post-99", "post-01", "post-0-top", "post--1", null])
    assert.equal(showsPart(model, "post", id), false);
  const numbered = { mirrors, repeats: [{
    ...row, separator: "", tail: "A", numbers: [2, { dimension: "last" }],
  }] };
  assert.ok(showsPart(numbered, "mate", "mate7A", { last: 7 }));
  assert.ok(!showsPart(numbered, "mate", "mate8A", { last: 7 }));
  assert.ok(!showsPart(numbered, "mate", "mate7"));
  const stepped = { repeats: [{ ...row, count: { dimension: "size" }, first: 1, step: 3 }] };
  assert.ok(showsPart(stepped, "post", "post-4", { size: 2 }));
  for (const id of ["post-0", "post-3", "post-7"])
    assert.equal(showsPart(stepped, "post", id, { size: 2 }), false);
  // A flight leaves the last rise to the landing.
  const flight = { repeats: [{
    parts: ["step"], first: 1, count: { operator: "-", left: { dimension: "steps" }, right: 1 },
    course: { type: "offset", offset: { y: 0.18, z: 0.3 } },
  }] } as const;
  for (const id of ["step-1", "step-3"]) assert.ok(showsPart(flight, "step", id, { steps: 4 }));
  for (const id of ["step-0", "step-4"]) assert.ok(!showsPart(flight, "step", id, { steps: 4 }));
  assert.ok(!showsPart(flight, "step", "step-1"));
});
