import assert from "node:assert/strict";
import { test } from "vitest";

import { arcSegments } from "./arcSegments";
import { modelForms } from "./modelForms";
import { roundSegments } from "./roundSegments";
import { roundTube } from "./roundTube";
import { torusPlan } from "./torusPlan";

test("a circle takes the fewest quarter splits whose sides stay a millimetre off it and turn twenty degrees", (): void => {
  for (const radius of [0.001, 0.05, 0.1, 0.25, 1, 10]) {
    const count: number = roundSegments(radius, 360);
    const holds = (sides: number): boolean => radius * (1 - Math.cos(Math.PI / sides)) <= 0.001 && 360 / sides <= 20;
    assert.equal(count % 4, 0);
    assert.ok(holds(count) && !holds(count - 4), `${radius} m takes ${count}`);
  }
});

test("a hoop takes no more bars than its size and error need, where halving its quarters takes more", (): void => {
  let taken: number = 0;
  let halved: number = 0;
  for (const radius of [0.5, 1, 2, 4]) {
    const holds = (bars: number): boolean => radius * (1 - Math.cos(Math.PI / bars)) <= 0.001;
    const built = modelForms({ shape: { type: "torus", radius, tube: 0.02 }, physical: true });
    assert.ok(built.success && holds(built.value.length));
    // The bend of the hoop gives the count at once, and quarters round it up.
    assert.ok(built.value.length <= 4 * Math.ceil(Math.PI / (4 * Math.acos(1 - 0.001 / radius))));
    taken += built.value.length;
    let bars: number = 4;
    while (!holds(bars)) bars *= 2;
    halved += bars;
  }
  assert.ok(taken < halved, `${taken} against ${halved}`);
});

test("a part of a circle takes no more sides than its own angle needs", (): void => {
  assert.deepEqual([0, 20, 21, 60, 90].map((degrees) => roundSegments(0.01, degrees)), [1, 1, 2, 3, 5]);
  assert.equal(roundSegments(0, 0), 1);
  assert.throws(() => roundSegments(0, -1), RangeError);
  // 20 degrees fits one segment when the turn limit is binding, while the next
  // representable binary64 above 20 degrees exceeds 20 and requires two.
  const nextAfter20: number = 20 + 16 * Number.EPSILON;
  assert.ok(nextAfter20 > 20);
  assert.equal(roundSegments(0.01, 20), 1);
  assert.equal(roundSegments(0.01, nextAfter20), 2);
  // Without the angle limit a small circle is a square.
  assert.equal(roundSegments(0.002, 360, { turn: 90 }), 4);
});

test("an arc holds a corner at every quarter direction inside it", (): void => {
  const count = (from: number, degrees: number): number => roundSegments(0.01, degrees, { from });
  // Nine edges of 20 degrees would pass 90 degrees with the middle of one.
  assert.equal(roundSegments(0.01, 180), 9);
  assert.equal(count(0, 180), 10);
  assert.equal(count(-45, 180), 12);
  assert.equal(count(30, 120), 6);
  // No quarter direction lies inside, so nothing changes.
  assert.equal(count(0, 90), 5);
  assert.equal(count(10, 60), 3);
  // A whole turn that begins between two of them.
  assert.equal(count(45, 360), 24);
  assert.equal(count(0, 360), 20);
  // 73 of 183 degrees take 183 edges, so the arc stays with the fewest.
  assert.equal(count(17, 183), 10);
});

test("edges that touch an arc meet its height with a middle", (): void => {
  assert.equal(roundSegments(0.01, 180, { from: 0, touch: "face" }), roundSegments(0.01, 180, { touch: "face" }));
});

test("sides that touch the circle keep their corners as close", (): void => {
  const count: number = roundSegments(3, 360, { touch: "face" });
  const corner = (sides: number): number => 3 * (1 / Math.cos(Math.PI / sides) - 1);
  assert.ok(corner(count) <= 0.001 && corner(count - 4) > 0.001);
});

test("rejects unrepresentable radii cleanly before allocating segments", (): void => {
  assert.throws(() => roundSegments(Number.MAX_VALUE, 360), RangeError);
  const result = modelForms({
    physical: true,
    shape: {
      type: "strut",
      radius: Number.MAX_VALUE,
      from: { part: null },
      to: { part: null, offset: { x: 0.6 } },
    },
  });
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.ok(result.errors.length > 0 && result.errors[0]!.kind === "range");
});

test("normalizes huge finite arc phase offsets without looping and rejects nonfinite offsets", (): void => {
  const largeFrom: number = 2 ** 60 + 256;
  const span: number = 256;
  const phase: number = ((largeFrom % 90) + 90) % 90;
  assert.equal(
    roundSegments(1, span, { from: largeFrom }),
    roundSegments(1, span, { from: phase }),
  );
  const plan = torusPlan({
    type: "torus",
    radius: 1,
    tube: 0.1,
    arc: { from: largeFrom, to: largeFrom + span },
  });
  const reduced = torusPlan({
    type: "torus",
    radius: 1,
    tube: 0.1,
    arc: { from: phase, to: phase + span },
  });
  assert.equal(plan.count, reduced.count);
  assert.equal(plan.length, reduced.length);

  // Negative large offsets and zero span terminate cleanly.
  const negFrom: number = -(2 ** 60 + 256);
  const negPhase: number = ((negFrom % 90) + 90) % 90;
  assert.equal(
    roundSegments(1, span, { from: negFrom }),
    roundSegments(1, span, { from: negPhase }),
  );
  assert.equal(roundSegments(1, 0, { from: largeFrom }), 1);
  assert.equal(roundSegments(1, 0, { from: -45 }), 1);

  for (const bad of [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assert.throws(() => roundSegments(1, 90, { from: bad }), RangeError);
    assert.throws(
      () => torusPlan({ type: "torus", radius: 1, tube: 0.1, arc: { from: bad, to: bad + 90 } }),
      RangeError,
    );
  }
});

test("enforces exact turn inequality and preflights huge spans, rounded tube rows, and coil bars before allocation", (): void => {
  // Exact binary64 turn inequality: 0.30000000000000004 > 3 * represented(0.1) strictly.
  assert.equal(roundSegments(0.01, 0.30000000000000004, { turn: 0.1 }), 4);
  assert.equal(roundSegments(0.01, 0.3, { turn: 0.1 }), 3);

  // Spans > 360 with phase alignment fail immediately without allocating quarter offsets.
  assert.throws(() => roundSegments(1e-6, 1e10, { from: 0 }), RangeError);
  assert.throws(
    () => arcSegments({ center: { x: 0, y: 0 }, radii: { x: 1e-6, y: 1e-6 }, from: 0, to: 1e10 }, { x: 1e-6, y: 1e-6 }),
    RangeError,
  );
  const badTubeArc = modelForms({
    physical: true,
    shape: {
      type: "tube",
      arc: { from: 0, to: 1e10 },
      stations: [
        { y: 0, outer: 1e-6 },
        { y: 1, outer: 1e-6 },
      ],
    },
  });
  assert.equal(badTubeArc.success, false);
  assert.equal(badTubeArc.value, null);

  // Rounded tube rejects unrepresentable round.segments = 2^53 before row emission.
  assert.throws(
    () =>
      roundTube([
        { y: 0, outer: 1, round: { radius: 0.1, segments: 2 ** 53 } },
        { y: 2, outer: 1 },
      ]),
    RangeError,
  );

  // Torus without sides preflights aggregate bar/coordinate capacity before materialization.
  assert.throws(
    () =>
      torusPlan({
        type: "torus",
        radius: 1,
        tube: 0.02,
        segments: 100000,
        winds: { turns: 10000, length: 1e9 },
      }),
    RangeError,
  );
  const hugeCoil = modelForms({
    physical: true,
    shape: {
      type: "torus",
      radius: 1,
      tube: 0.02,
      segments: 100000,
      winds: { turns: 10000, length: 1e9 },
    },
  });
  assert.equal(hugeCoil.success, false);
  assert.equal(hugeCoil.value, null);
});
