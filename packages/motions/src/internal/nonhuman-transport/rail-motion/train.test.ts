import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { RailTripFixture } from "../../test/motions/entity/internal/RailTripFixture";
import { train } from "./train";

describe("train", () => {
  const { CARS, LINE, RUN, near, track } = RailTripFixture;

  test("lays the cars in order behind the head and holds them at both stops", () => {
    const consist = train({ path: LINE, run: RUN, cars: CARS });
    assert.ok(consist.success);
    const { value } = consist;
    assert.deepEqual(value.entities.map(({ id }) => id), ["head", "tail"]);
    assert.deepEqual(value.instants, [
      { name: "depart", time: 2 },
      { name: "arrive", time: value.end },
    ]);
    // Each car's frame is at its front: the tail's 2.5 m behind the head.
    // The lead car's model sits 1 m behind its frame.
    for (const [t, lead, tail] of [
      [value.end + 1, 9, 7.5],
      [1, 3, 1.5],
      [2, 3, 1.5],
      [value.end, 9, 7.5],
    ] as const) {
      const [a, b] = value.at(t);
      assert.ok(near(a!.root.position, { x: 0, y: 0, z: lead }));
      assert.ok(near(b!.root.position, { x: 0, y: 0, z: tail }));
    }
  });

  test("refuses a departure that leaves the tail off the open track", () => {
    const short = train({ path: LINE, run: { ...RUN, from: 3.99 }, cars: CARS });
    assert.ok(!short.success);
    assert.equal(short.errors[0]?.cause, "head");
    assert.equal(short.errors[0]?.axis, "run.from");
    // The consist occupies its two lengths and the gap between them.
    assert.ok(Math.abs((short.errors[0]?.feasible?.minimum ?? 0) - 4) <= 1e-9);
    assert.ok(Math.abs((short.errors[0]?.feasible?.maximum ?? 0) - 12) <= 1e-9);
  });

  test("runs across a closed track's seam to the same point a lap on", () => {
    // A 4 m square: the tail's front 2.5 m behind a head at 0.5 m, and again
    // a full 16 m lap later, lies 2 m along the closing edge.
    const square = track(
      [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: 4 },
        { x: 4, y: 0, z: 4 },
        { x: 4, y: 0, z: 0 },
      ],
      true,
    );
    const loop = train({ path: square, run: { ...RUN, from: 0.5, to: 16.5 }, cars: CARS });
    assert.ok(loop.success);
    for (const t of [loop.value.end, 2]) assert.ok(near(loop.value.at(t)[1]!.root.position, { x: 2, y: 0, z: 0 }));
  });
});
