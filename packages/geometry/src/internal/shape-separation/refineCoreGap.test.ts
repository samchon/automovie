import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { assembleSeparationCore } from "./assembleSeparationCore";
import { refineCoreGap } from "./refineCoreGap";

const origin = { x: 0, y: 0, z: 0 };
const transform = { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const left = assembleSeparationCore(transform, [origin], [], [], 0);

function project(...vertices: IAutoMovieVector3[]) {
  return read(vertices, false);
}

function read(vertices: IAutoMovieVector3[], witnesses: boolean) {
  const right = assembleSeparationCore(transform, vertices, [], [], 0);
  const frame = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  // Packing appends one integer triple per vertex. The general triangle
  // search appends retained simplex vertices again after each improvement.
  const writes = vi.spyOn(Array.prototype, "push");
  try {
    const gap = refineCoreGap(left, frame, 0, right, frame, 0, witnesses);
    const triples = writes.mock.calls.filter(([value]) =>
      Array.isArray(value) && value.length === 3 && typeof value[0] === "bigint",
    ).length;
    return { gap, unit: 1n << BigInt(-gap.scale), triples };
  } finally {
    writes.mockRestore();
  }
}

test("the first edge projects to its midpoint or endpoint with the exact divisor", () => {
  const end = { x: 2, y: 1, z: 0 };
  const { gap, unit, triples } = project({ x: 1, y: 2, z: 0 }, end);
  assert.ok(triples <= 3);
  // The nearest point on x + y = 3 is (3/2, 3/2).
  const cube = unit * unit * unit;
  assert.equal(gap.denominator, 2n * unit * unit);
  assert.deepEqual(gap.direction, [3n * cube, 3n * cube, 0n]);
  assert.equal(gap.squared, 18n * cube * cube);

  const crossing = project({ x: -1, y: 0, z: 0 }, { x: 2, y: 0, z: 0 });
  assert.ok(crossing.triples <= 3);
  assert.equal(crossing.gap.squared, 0n);
  assert.equal(crossing.gap.denominator, 1n);
  assert.equal(crossing.gap.interior, false);

  // At y = 3 the segment is perpendicular to the endpoint radius.
  // At y = 4 its infinite line projects beyond the endpoint.
  for (const y of [3, 4]) {
    const answer = project({ x: 1, y, z: 0 }, end);
    assert.ok(answer.triples <= 3);
    assert.equal(answer.gap.denominator, 1n);
    assert.deepEqual(answer.gap.direction, [2n * answer.unit, answer.unit, 0n]);
    assert.equal(answer.gap.squared, 5n * answer.unit * answer.unit);
  }
});

test("equal first supports keep declaration order and the corresponding exact divisor", () => {
  const first = { x: 1, y: 2, z: 0 };
  const middle = { x: 1, y: 0, z: 0 };
  const last = { x: 1, y: -1, z: 0 };
  const edge = project(first, middle, last);
  const vertex = project(middle, first, last);
  assert.equal(edge.gap.denominator, 9n * edge.unit * edge.unit);
  assert.equal(vertex.gap.denominator, 1n);
  for (const { gap, unit } of [edge, vertex]) {
    assert.deepEqual(gap.direction, [gap.denominator * unit, 0n, 0n]);
    assert.equal(gap.squared, gap.denominator * gap.denominator * unit * unit);
  }
});

test("a singleton retaining the face determinant 192 still projects in vertex units", () => {
  const p = { x: 1, y: 5, z: 0 };
  const q = { x: 5, y: 1, z: 0 };
  const r = { x: 2, y: 2, z: 2 };
  // At R both edges are perpendicular to R. Their Gram matrix
  // has diagonal 14 and off-diagonal -2 in world units.
  const face = project(p, q, r);
  const square = face.unit * face.unit;
  assert.equal(face.gap.denominator, 192n * square * square);
  const coordinate = 2n * face.unit * face.gap.denominator;
  assert.deepEqual(face.gap.direction, [coordinate, coordinate, coordinate]);

  // The next support S moves the closest point two fifths along RS.
  const s = { x: 3, y: 2, z: 0 };
  const { gap, unit, triples } = project(p, q, r, s);
  const direct = project(r, s);
  assert.deepEqual(direct.gap, gap);
  assert.ok(direct.triples <= 3);
  // Beyond packing S, the scaled face needs another general projection.
  assert.ok(triples > face.triples + 1);
  const cube = unit * unit * unit;
  assert.equal(gap.denominator, 5n * unit * unit);
  assert.deepEqual(gap.direction, [12n * cube, 10n * cube, 6n * cube]);
  assert.equal(gap.squared, 280n * cube * cube);
});

test("three tied faces keep the first face divisor and the same clipped witness", () => {
  const p = { x: 41, y: 246, z: 82 };
  const q = { x: 164, y: -41, z: 246 };
  const r = { x: 164, y: 164, z: 41 };
  const s = { x: 96, y: 128, z: 128 };
  // PQR projects to its centroid, leaving [R,Q,P]. Both R-S and
  // Q-S are perpendicular to S. Their cross product is -3485*(3,4,4).
  // The other two faces tie at S as an endpoint with divisor one.
  const { gap, unit } = project(p, q, r, s);
  const square = unit * unit;
  const divisor = 41n * 3485n * 3485n * square * square;
  const scale = divisor * unit;
  assert.equal(gap.denominator, divisor);
  assert.deepEqual(gap.direction, [96n * scale, 128n * scale, 128n * scale]);
  assert.equal(gap.squared, 41984n * scale * scale);
  assert.deepEqual(read([p, q, r, s], true).gap, {
    ...gap, grid: [0n, 0n, 0n, 0n, 0n, 0n, 96n * scale, 128n * scale, 128n * scale],
    several: false,
  });
});

test("the three-face projection agrees with the isolated winning edge and both witnesses", () => {
  const p = { x: 8, y: 48, z: 16 };
  const q = { x: 32, y: -8, z: 48 };
  const r = { x: 32, y: 32, z: 8 };
  const s = { x: 24, y: 24, z: 21 };
  // The foot lies 9/1817 of the way from S to Q.
  const { gap, unit } = project(p, q, r, s);
  const cube = unit * unit * unit;
  assert.equal(gap.denominator, 1817n * unit * unit);
  assert.deepEqual(gap.direction, [43680n * cube, 43320n * cube, 38400n * cube]);
  assert.deepEqual(gap, project(s, q).gap);
  assert.deepEqual(read([p, q, r, s], true).gap, read([s, q], true).gap);
});
