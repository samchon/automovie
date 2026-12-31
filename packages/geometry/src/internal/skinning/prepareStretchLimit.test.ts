import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareStretchLimit } from "./prepareStretchLimit";

// An axial edge starts at three rest lengths. A feasible endpoint lies in
// [-2, 2], so the bisection bracket spans at most five lengths. Its relative
// stopping width is sqrt(eps). Reserve 64 eps per unit of the two-unit cap
// for the squared-stretch threshold and rounding in the endpoint arithmetic.
const AXIAL_ERROR: number = 5 * Math.sqrt(Number.EPSILON) + 128 * Number.EPSILON;

/** Replay and storage layout changes must preserve every finite binary64 value, including signed zero. */
function assertIdenticalShift(actual: Float64Array, expected: Float64Array): void {
  assert.equal(actual.length, expected.length);
  for (let i: number = 0; i < actual.length; ++i)
    assert.ok(
      Number.isFinite(actual[i]) && Object.is(actual[i], expected[i]),
      `different displacement at component ${i}`,
    );
}

/** The fixed column is (0.6, 0.6) and the free one starts at (1, 3) in rest-edge units. */
function assertFixedEdgeBound(shift: Float64Array, sign: 1 | -1): void {
  for (let i: number = 0; i < 6; ++i) assert.equal(shift[i], 0);
  assert.equal(shift[8], 0);
  const x: number = 1 + sign * shift[6]!;
  const y: number = 3 + sign * shift[7]!;
  // For a planar matrix F, the singular values' sum and absolute difference
  // are sqrt(||F||² ± 2 det F) in some order. The larger singular value
  // is half their sum. The solver allows 64 eps in squared stretch, hence
  // 32 eps in unit stretch. Allow another 32 eps for the two norms and sum.
  const stretch: number =
    (Math.hypot(0.6 + y, x - 0.6) + Math.hypot(0.6 - y, x + 0.6)) / 2;
  assert.ok(stretch <= 1 + 64 * Number.EPSILON, `maximum stretch ${stretch}`);
}

test("a rigid shift of a tilted triangle leaves its differential unchanged", (): void => {
  const ids: Int32Array = new Int32Array([0, 1, 2]);
  const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
    prepareStretchLimit(
      ids,
      new Float64Array([1, 0, 1]),
      new Float64Array([0.5]),
      ids,
      new Float64Array([1, 1, 1]),
      ids,
      new Float64Array(3),
      2,
    )();
  const positions: Float64Array = new Float64Array([0, 0, 0, 0, 1, 0, 0, 0, 1]);
  const frames: Float64Array = new Float64Array([0, 1, 0, 0, 0, 1, 1, 0, 0]);
  const shift: Float64Array = new Float64Array([1, 3, -2, 1, 3, -2, 1, 3, -2]);
  const expected: Float64Array = shift.slice();
  limit(positions, shift, new Float64Array(9), frames);
  assertIdenticalShift(shift, expected);
});

test("a degenerate face leaves strain propagation through adjacent triangles unchanged", (): void => {
  // The first edge stretches the next one. Its correction reaches the
  // third face on a later pass, crossing a gap in the second layout.
  function solve(gap: boolean, step: number, span: number): Float64Array {
    const ids: number[] = [0, 1, 2, 1, 3, 4];
    const inverse: number[] = [1, 0, 1, 1, 0, 1];
    const area: number[] = [0.5, 0.5];
    if (gap) {
      ids.push(0, 0, 0);
      inverse.push(0, 0, 0);
      area.push(0);
    }
    ids.push(3, 5, 6);
    inverse.push(1, 0, 1);
    area.push(0.5);
    const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
      prepareStretchLimit(
        Int32Array.from(ids),
        Float64Array.from(inverse),
        Float64Array.from(area),
        new Int32Array([0, 1, 3]),
        new Float64Array([step, step, 0, 0.25, 0, 0, 0]),
        new Int32Array([0, 1, 2, 3, 4, 5, 6]),
        new Float64Array(7),
        2,
      )();
    const positions: Float64Array = new Float64Array([
      0, 0, 0, 3, 0, 0, 0, 1, 0,
      3 + span, 0, 0, 3, 1, 0, 4.5 + span, 0, 0, 3 + span, 1, 0,
    ]);
    const shift: Float64Array = new Float64Array(positions.length);
    limit(positions, shift, new Float64Array(positions.length));
    assert.ok(shift[9]! < 0);
    return shift;
  }
  assertIdenticalShift(solve(true, 0.25, 2), solve(false, 0.25, 2));
  // A shorter second edge starts with slack. The small steps postpone
  // activation of the third face until after the first restart.
  assertIdenticalShift(solve(true, 7e-6, 1.5), solve(false, 7e-6, 1.5));
});

test("rebuilds the active support when a stiff component outlasts its neighbour", (): void => {
  // The free x columns start at length three. A much smaller step on the
  // second island keeps it active after the first one has become feasible.
  const slowStep: number = 2e-5;
  const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
    prepareStretchLimit(
      new Int32Array([0, 1, 2, 0, 0, 0, 3, 4, 5]),
      new Float64Array([1, 0, 1, 0, 0, 0, 1, 0, 1]),
      new Float64Array([0.5, 0, 0.5]),
      new Int32Array([1, 2, 4, 5]),
      new Float64Array([0, 1, 1, 0, slowStep, slowStep]),
      new Int32Array([0, 1, 2, 3, 4, 5]),
      new Float64Array(6),
      2,
    )();
  const positions: Float64Array = new Float64Array([
    0, 0, 0, 3, 0, 0, 0, 1, 0,
    0, 0, 0, 3, 0, 0, 0, 1, 0,
  ]);
  const shift: Float64Array = new Float64Array(18);
  limit(positions, shift, new Float64Array(18));
  for (const i of [3, 12]) {
    const length: number = positions[i]! + shift[i]!;
    // At restart an axial excess e changes the shift by step * area * e / 3.
    // Near a shift of -1, half an ulp is at most eps / 2. A smaller update
    // can round back to the same shift. Include the two-unit cap's roundoff.
    const step: number = i === 3 ? 1 : slowStep;
    const excess: number = (3 / step + 128) * Number.EPSILON;
    assert.ok(length > 0 && length <= 2 + excess, `edge length ${length}`);
  }
  for (let i: number = 0; i < shift.length; ++i)
    if (i !== 3 && i !== 12) assert.equal(shift[i], 0);
});

test("returns exact solver flags, exact single-edge projection, and clean reuse across feasible-impossible-feasible poses with zero-area holes", (): void => {
  // Leading and interior zero-area faces surround two independent active triangles.
  const factory = prepareStretchLimit(
    new Int32Array([0, 0, 0, 0, 1, 2, 0, 0, 0, 3, 4, 5]),
    new Float64Array([0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1]),
    new Float64Array([0, 0.5, 0, 0.5]),
    new Int32Array([1, 5]),
    new Float64Array([0, 1, 0, 0, 0, 1]),
    new Int32Array([0, 1, 2, 3, 4, 5]),
    new Float64Array(6),
    2,
  );
  const reused = factory();
  const rhs: Float64Array = new Float64Array(18);
  const feasiblePos: Float64Array = new Float64Array([
    0, 0, 0, 3, 0, 0, 0, 1, 0,
    0, 0, 0, 1, 0, 0, 0, 3, 0,
  ]);
  const impossiblePos: Float64Array = new Float64Array([
    0, 0, 0, 1, 0, 0, 0, 3, 0, // fixed edge (0,2) has length 3 > cap 2 -> stretched: true
    0, 0, 0, 3, 0, 0, 0, 1, 0, // fixed edge (3,4) has length 3 > cap 2 -> stretched: true
  ]);

  const s1: Float64Array = new Float64Array(18);
  const f1 = reused(feasiblePos, s1, rhs);
  assert.deepEqual(f1, { stretched: false, leaned: false });
  // Exact single-edge projection brings edge (0,1) from 3 -> 2 (shift -1) and edge (3,5) from 3 -> 2 (shift -1).
  assert.ok(Math.abs(3 + s1[3]! - 2) <= AXIAL_ERROR, `edge 1 length ${3 + s1[3]!}`);
  assert.ok(Math.abs(3 + s1[16]! - 2) <= AXIAL_ERROR, `edge 2 length ${3 + s1[16]!}`);
  // Fixed vertices remain strictly zero.
  for (const fixedIdx of [0, 1, 2, 6, 7, 8, 9, 10, 11, 12, 13, 14])
    assert.equal(s1[fixedIdx], 0);

  // Impossible pose reports stretched: true without poisoning subsequent feasible solve.
  const sImp: Float64Array = new Float64Array(18);
  const fImp = reused(impossiblePos, sImp, rhs);
  assert.deepEqual(fImp, { stretched: true, leaned: false });

  // Re-run feasible pose on reused instance and compare bit-identically to a fresh instance.
  const s2: Float64Array = new Float64Array(18);
  const f2 = reused(feasiblePos, s2, rhs);
  const sFresh: Float64Array = new Float64Array(18);
  const fFresh = factory()(feasiblePos, sFresh, new Float64Array(18));
  assert.deepEqual(f2, fFresh);
  assertIdenticalShift(s2, sFresh);
  assertIdenticalShift(s2, s1);
});

test("a face of three fixed corners over the limit is told and leaves the other faces limited", (): void => {
  // The first face has no free corner. The second has one, three rest lengths above its fixed edge.
  for (const [wide, over] of [[3, true], [1, false]] as const) {
    const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> = prepareStretchLimit(
      new Int32Array([0, 1, 2, 3, 4, 5]),
      new Float64Array([1, 0, 1, 1, 0, 1]),
      new Float64Array([0.5, 0.5]),
      new Int32Array([5]),
      new Float64Array([0, 0, 0, 0, 0, 1]),
      new Int32Array([0, 1, 2, 3, 4, 5]),
      new Float64Array(6),
      2,
    )();
    const positions: Float64Array = new Float64Array([
      0, 0, 0, wide, 0, 0, 0, 1, 0,
      10, 0, 0, 11, 0, 0, 10, 3, 0,
    ]);
    const shift: Float64Array = new Float64Array(positions.length);
    assert.equal(limit(positions, shift, new Float64Array(positions.length)).stretched, over);
    for (let i: number = 0; i < 15; ++i) assert.equal(shift[i], 0);
    // The columns of the second face are (1, 0, 0) and the free edge. The larger singular value
    // of a planar [[a, c], [b, d]] is half the sum of |(a + d, b - c)| and |(a - d, b + c)|.
    const [c, d] = [shift[15]!, 3 + shift[16]!];
    assert.equal(shift[17], 0);
    const stretch: number = (Math.hypot(1 + d, -c) + Math.hypot(1 - d, c)) / 2;
    assert.ok(stretch <= 2 * (1 + 64 * Number.EPSILON), `${stretch}`);
    assert.ok(d > 2 - 4 * AXIAL_ERROR, `${d}`);
  }
});

test("tells that the limit does not hold where two fixed corners lie too far apart", (): void => {
  const ids: Int32Array = new Int32Array([0, 1, 2]);
  const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
    prepareStretchLimit(ids, new Float64Array([1, 0, 1]), new Float64Array([0.5]), new Int32Array([2]), new Float64Array([0, 0, 1]), ids, new Float64Array(3), 2)();
  const shift: Float64Array = new Float64Array(9);
  assert.deepEqual(limit(new Float64Array([0, 0, 0, 3, 0, 0, 0, 1, 0]), shift, new Float64Array(9)), { stretched: true, leaned: false });
  assert.ok(shift.every(Number.isFinite));
});

test("restores the stretch limit when a fixed edge precludes the requested inclination", (): void => {
  // A fixed first column of (0.6, 0.6) cannot have unit projection
  // on the frame's first axis. Its length is still strictly below one.
  const ids: Int32Array = new Int32Array([0, 1, 2]);
  const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
    prepareStretchLimit(
      ids,
      new Float64Array([1, 0, 1]),
      new Float64Array([0.5]),
      new Int32Array([2]),
      new Float64Array([0, 0, 1]),
      ids,
      new Float64Array(3),
      1,
    )();
  const positions: Float64Array = new Float64Array([0, 0, 0, 0.6, 0.6, 0, 1, 3, 0]);
  const shift: Float64Array = new Float64Array(9);
  const rhs: Float64Array = new Float64Array(9);
  assert.deepEqual(limit(positions, shift, rhs, new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1])), { stretched: false, leaned: true });
  assertFixedEdgeBound(shift, 1);
  const restored: Float64Array = shift.slice();
  assert.deepEqual(limit(positions, shift, rhs), { stretched: false, leaned: false });
  assertIdenticalShift(shift, restored);
});

test("coupled free corners preserve their symmetric correction through fallback", (): void => {
  // Both fixed edges violate the inclination constraint. Pair their
  // free corners so each receives a share of the other's force.
  function solve(gap: boolean, sign: 1 | -1): Float64Array {
    const ids: Int32Array = new Int32Array(
      gap ? [0, 1, 2, 0, 0, 0, 3, 4, 5] : [0, 1, 2, 3, 4, 5],
    );
    const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
      prepareStretchLimit(
        ids,
        new Float64Array(gap ? [1, 0, 1, 0, 0, 0, 1, 0, 1] : [1, 0, 1, 1, 0, 1]),
        new Float64Array(gap ? [0.5, 0, 0.5] : [0.5, 0.5]),
        new Int32Array([2, 5]),
        new Float64Array([0, 0, 1, 0, 0, 1]),
        new Int32Array([0, 1, 5, 3, 4, 2]),
        new Float64Array([0, 0, 0.25, 0, 0, 0.25]),
        1,
      )();
    const frames: Float64Array = new Float64Array(3 * ids.length);
    for (let i: number = 0; i < frames.length; i += 9) {
      frames[i] = frames[i + 4] = i === 0 ? 1 : sign;
      frames[i + 8] = 1;
    }
    const positions: Float64Array = new Float64Array([
      0, 0, 0, 0.6, 0.6, 0, 1, 3, 0,
      0, 0, 0, sign * 0.6, sign * 0.6, 0, sign, sign * 3, 0,
    ]);
    const shift: Float64Array = new Float64Array(positions.length);
    limit(positions, shift, new Float64Array(positions.length), frames);
    assertFixedEdgeBound(shift.subarray(0, 9), 1);
    assertFixedEdgeBound(shift.subarray(9), sign);
    // Equal and opposite loads are the two eigenmodes of the symmetric
    // compliance block. A half-turn negates both moving components exactly.
    for (const i of [6, 7]) assert.equal(shift[9 + i], sign * shift[i]!);
    assert.ok(Math.hypot(1 + shift[6]!, 3 + shift[7]!) <= 1);
    return shift;
  }
  for (const sign of [1, -1] as const)
    assertIdenticalShift(solve(true, sign), solve(false, sign));
});

test("the unloaded mate follows the loaded corner in the compliance ratio", (): void => {
  // The second triangle shortens without ever reaching the extension
  // limit. Only the first corner supplies force to this coupled block.
  const limit: ReturnType<ReturnType<typeof prepareStretchLimit>> =
    prepareStretchLimit(
      new Int32Array([0, 1, 2, 0, 0, 0, 3, 4, 5]),
      new Float64Array([1, 0, 1, 0, 0, 0, 1, 0, 1]),
      new Float64Array([0.5, 0, 0.5]),
      new Int32Array([1, 4]),
      new Float64Array([0, 1, 0, 0, 1, 0]),
      new Int32Array([0, 4, 2, 3, 1, 5]),
      new Float64Array([0, 0.25, 0, 0, 0.25, 0]),
      2,
    )();
  const positions: Float64Array = new Float64Array([
    0, 0, 0, 3, 0, 0, 0, 1, 0,
    0, 0, 0, 1, 0, 0, 0, 1, 0,
  ]);
  const shift: Float64Array = new Float64Array(positions.length);
  limit(positions, shift, new Float64Array(positions.length));
  // The unloaded mate inherits one quarter of the loaded edge's error.
  assert.ok(Math.abs(3 + shift[3]! - 2) < AXIAL_ERROR);
  assert.ok(Math.abs(shift[12]! + 0.25) < AXIAL_ERROR / 4);
  assert.equal(shift[12], shift[3]! / 4);
});

test("preserves independently rotated islands across a large solve and a change of pose", (): void => {
  // More islands than fit in the bounded queue storage. Rotating the
  // coordinates and the frame together must rotate each correction exactly.
  const count: number = 17000;
  const ids: Int32Array = new Int32Array(3 * count);
  const active: Int32Array = new Int32Array(2 * count);
  const step: Float64Array = new Float64Array(ids.length);
  const inverse: Float64Array = new Float64Array(ids.length);
  for (let i: number = 0; i < count; ++i) {
    const v: number = 3 * i;
    ids.set([v, v + 1, v + 2], v);
    active.set([v + 1, v + 2], 2 * i);
    step[v + 1] = step[v + 2] = 1;
    inverse[v] = inverse[v + 2] = 1;
  }
  const instantiate: ReturnType<typeof prepareStretchLimit> = prepareStretchLimit(
    ids,
    inverse,
    new Float64Array(count).fill(0.5),
    active,
    step,
    ids,
    new Float64Array(ids.length),
    2,
  );
  const limit: ReturnType<typeof instantiate> = instantiate();
  const positions: Float64Array = new Float64Array(9 * count);
  const frames: Float64Array = new Float64Array(positions.length);
  const rhs: Float64Array = new Float64Array(positions.length);
  const first: Float64Array = pose(limit, 0);
  pose(limit, 1);
  pose(limit, 2);
  assertIdenticalShift(pose(limit, 0), first);
  assertIdenticalShift(pose(instantiate(), 0), first);

  function pose(run: ReturnType<typeof instantiate>, turn: number): Float64Array {
    positions.fill(0);
    frames.fill(0);
    for (let i: number = 0; i < count; ++i) {
      const o: number = 9 * i;
      const x: number = (i + turn) % 3;
      const y: number = (x + 1) % 3;
      frames[o + x] = frames[o + 3 + y] = frames[o + 6 + (x + 2) % 3] = 1;
      // The first pose visits consecutive faces. The next one leaves
      // gaps but still overflows storage. The last halves the active set.
      const idle: boolean = turn === 1 ? i % 100 === 99 : turn === 2 && i % 2 === 1;
      positions[o + 3 + x] = idle ? 1 : 3;
      positions[o + 6 + y] = 1;
    }
    const shift: Float64Array = new Float64Array(positions.length);
    run(positions, shift, rhs, frames);
    const correction: number = shift[3 + turn]!;
    assert.ok(Math.abs(3 + correction - 2) < AXIAL_ERROR);
    for (let i: number = 0; i < count; ++i) {
      const column: number = 3 + (i + turn) % 3;
      for (let d: number = 0; d < 9; ++d)
        assert.equal(
          shift[9 * i + d],
          d === column && positions[9 * i + d] === 3 ? correction : 0,
        );
    }
    return shift;
  }
});

test("a fixed edge beyond the limit stays reported even when the free column fits", () => {
  const ids = Int32Array.of(0, 1, 2);
  const limit = prepareStretchLimit(
    ids, Float64Array.of(1, 0, 1), Float64Array.of(0.5),
    Int32Array.of(2), Float64Array.of(0, 0, 1), ids, new Float64Array(3), 1,
  )();
  for (const span of [2, 1, 0.5, 2]) {
    const shift = new Float64Array(9);
    const result = limit(Float64Array.of(0, 0, 0, span, 0, 0, 0, 0.5, 0), shift, new Float64Array(9));
    assert.deepEqual(result, { stretched: span > 1, leaned: false });
    assertIdenticalShift(shift, new Float64Array(9));
  }
});
