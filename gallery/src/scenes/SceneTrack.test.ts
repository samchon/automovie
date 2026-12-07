import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { SceneTrack } from "./SceneTrack";

/** Reads of each track field, counted by getters on the input. */
interface IReads {
  fps: number;
  frames: number;
  duration: number;
  orders: number;
  values: number;
}

/**
 * Three frames at 2 fps ending at 1.25 s, so the last interval is 0.75 s long:
 * frame 0 at 0 s, frame 1 at 0.5 s, frame 2 at 1.25 s. One group, one entry.
 */
function counted(reads: IReads): SceneTrack.ITrack {
  const q: number = 23170; // round(32767 · sin 45°)
  const values: Int16Array = Int16Array.from([
    ...[0, 0, 0, 0, 0, 0, 32767],
    ...[1000, -2000, 500, 0, 0, 0, 32767],
    ...[1500, 0, 0, 0, 0, q, q],
  ]);
  const orders: string[][] = [["frame"]];
  return {
    get fps(): number {
      reads.fps++;
      return 2;
    },
    get frames(): number {
      reads.frames++;
      return 3;
    },
    get duration(): number {
      reads.duration++;
      return 1.25;
    },
    get orders(): string[][] {
      reads.orders++;
      return orders;
    },
    get values(): SceneTrack.Values {
      reads.values++;
      return values;
    },
  };
}

function none(): IReads {
  return { fps: 0, frames: 0, duration: 0, orders: 0, values: 0 };
}

function decode(
  reader: SceneTrack.IReader,
  seconds: number,
): SceneTrack.ITransform {
  const into: SceneTrack.ITransform = {
    position: [0, 0, 0],
    rotation: [0, 0, 0, 1],
  };
  reader.seek(seconds);
  reader.read(0, into);
  return into;
}

function same(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void =>
    assert.ok(Object.is(value, expected[i]), `${i}: ${value} vs ${expected[i]}`),
  );
}

describe("SceneTrack.prepare", () => {
  test("reads each track field once at preparation and none while seeking", () => {
    const reads: IReads = none();
    const reader: SceneTrack.IReader = SceneTrack.prepare(counted(reads));
    assert.deepEqual(reads, {
      fps: 1,
      frames: 1,
      duration: 1,
      orders: 1,
      values: 1,
    });

    // Repeated, reversed, shuffled and interleaved seeks.
    const into: SceneTrack.ITransform = {
      position: [0, 0, 0],
      rotation: [0, 0, 0, 1],
    };
    for (const seconds of [0, 0.25, 0.25, 1.25, 0.875, 0.5, -1, 9, 0.1, 1])
      for (let repeat: number = 0; repeat < 3; repeat++) {
        reader.seek(seconds);
        reader.read(0, into);
      }
    assert.deepEqual(reads, {
      fps: 1,
      frames: 1,
      duration: 1,
      orders: 1,
      values: 1,
    });
  });

  test("holds the first frame before the film and at its start, with positive zeros", () => {
    const reader: SceneTrack.IReader = SceneTrack.prepare(counted(none()));
    for (const seconds of [-1, 0]) {
      const read: SceneTrack.ITransform = decode(reader, seconds);
      same(read.position, [0, 0, 0]);
      same(read.rotation, [0, 0, 0, 1]);
    }
  });

  test("interpolates a full interval linearly in millimetres", () => {
    const read: SceneTrack.ITransform = decode(
      SceneTrack.prepare(counted(none())),
      0.25,
    );
    // Frame 0.5: half of (1000, -2000, 500) mm.
    same(read.position, [0.5, -1, 0.25]);
    same(read.rotation, [0, 0, 0, 1]);
  });

  test("stretches the shortened last interval to the exact end", () => {
    const reader: SceneTrack.IReader = SceneTrack.prepare(counted(none()));
    // 0.875 s lies half way through the last interval [0.5, 1.25].
    const middle: SceneTrack.ITransform = decode(reader, 0.875);
    same(middle.position, [1.25, -1, 0.25]);
    // Half way from the identity to a 90° turn about z is a 45° turn.
    const half: number = Math.PI / 8;
    assert.ok(Math.abs(middle.rotation[2] - Math.sin(half)) < 1e-4);
    assert.ok(Math.abs(middle.rotation[3] - Math.cos(half)) < 1e-4);
    assert.ok(
      Math.abs(Math.hypot(...middle.rotation) - 1) < 1e-15,
      "a unit quaternion",
    );

    for (const seconds of [1.25, 9]) {
      const end: SceneTrack.ITransform = decode(reader, seconds);
      same(end.position, [1.5, 0, 0]);
      assert.equal(end.rotation[2], end.rotation[3]);
      assert.ok(Math.abs(end.rotation[3] - Math.SQRT1_2) < 1e-15);
    }
  });

  test("decodes the same bits for a second however it is reached", () => {
    const reader: SceneTrack.IReader = SceneTrack.prepare(counted(none()));
    const first: SceneTrack.ITransform = decode(reader, 0.875);
    const expected: number[] = [...first.position, ...first.rotation];
    for (const before of [1.25, 0, 0.3, 0.875, -2]) {
      decode(reader, before);
      const again: SceneTrack.ITransform = decode(reader, 0.875);
      same([...again.position, ...again.rotation], expected);
    }
  });

  test("keeps each reader's cursor apart when readers interleave", () => {
    const track: SceneTrack.ITrack = counted(none());
    const early: SceneTrack.IReader = SceneTrack.prepare(track);
    const late: SceneTrack.IReader = SceneTrack.prepare(track);
    early.seek(0.25);
    late.seek(1.25);
    const into: SceneTrack.ITransform = {
      position: [0, 0, 0],
      rotation: [0, 0, 0, 1],
    };
    early.read(0, into);
    same(into.position, [0.5, -1, 0.25]);
    late.read(0, into);
    same(into.position, [1.5, 0, 0]);
  });

  test("clamps a fixed-rate track to its frames", () => {
    const values: Int16Array = Int16Array.from([
      ...[0, 0, 0, 0, 0, 0, 32767],
      ...[2000, 0, 0, 0, 0, 0, 32767],
    ]);
    const reader: SceneTrack.IReader = SceneTrack.prepare({
      fps: 4,
      frames: 2,
      orders: [["frame"]],
      values,
    });
    same(decode(reader, 0.125).position, [1, 0, 0]);
    same(decode(reader, 3).position, [2, 0, 0]);
  });
});

describe("SceneTrack.encode", () => {
  test("widens to 32-bit values past ±32.767 m and decodes the stored millimetre", () => {
    function track(x: number): SceneTrack.ITrack {
      const orders: string[][] = [["frame"]];
      return {
        fps: 1,
        frames: 1,
        orders,
        values: SceneTrack.encode(
          [[[{ bone: "frame", position: [x, 0, 0], rotation: [0, 0, 0, -1] }]]],
          orders,
        ),
      };
    }
    const compact: SceneTrack.ITrack = track(32.767);
    assert.ok(compact.values instanceof Int16Array);
    same(decode(SceneTrack.prepare(compact), 0).position, [32.767, 0, 0]);

    const wide: SceneTrack.ITrack = track(-32.768);
    assert.ok(wide.values instanceof Int32Array);
    same(decode(SceneTrack.prepare(wide), 0).position, [-32.768, 0, 0]);
    // q and -q are one rotation; the stored one has w ≥ 0.
    same(decode(SceneTrack.prepare(wide), 0).rotation, [0, 0, 0, 1]);
  });

  test("refuses a frame whose entries differ from the group's order", () => {
    assert.throws(
      () =>
        SceneTrack.encode(
          [[[{ bone: "hips", position: [0, 0, 0], rotation: [0, 0, 0, 1] }]]],
          [["frame"]],
        ),
      /other entries than its order/,
    );
  });
});
