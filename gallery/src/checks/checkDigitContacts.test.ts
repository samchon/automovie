import type { IAutoMoviePhysicalShape, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkDigitContacts } from "./checkDigitContacts";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
const PAD: number = 0.008;

function at(x: number, y: number = 0, z: number = 0): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: IDENTITY };
}

const base = { material: "fixture", transform: at(0) };
const pad: IAutoMoviePhysicalShape = { ...base, kind: "sphere", id: "pad", radius: PAD };

/** Each rigid grip shape, with the half width its thumb and index close on along X. */
const OBJECTS: readonly { name: string; half: number; shape: IAutoMoviePhysicalShape }[] = [
  { name: "cylinder", half: 0.03, shape: { ...base, kind: "capsule", id: "cylinder", radius: 0.03, halfLength: 0.08 } },
  {
    name: "box handle", half: 0.012,
    shape: { ...base, kind: "box", id: "handle", halfExtents: { x: 0.012, y: 0.06, z: 0.01 } },
  },
  {
    name: "thin plate", half: 0.001,
    shape: { ...base, kind: "box", id: "plate", halfExtents: { x: 0.001, y: 0.08, z: 0.05 } },
  },
];

const TIMES: readonly number[] = [1, 1.25, 1.5, 1.75, 2];

/**
 * A thumb and an index on either side of an object, with the ring finger free
 * and well away. `off` moves the index outward, `along` moves it on the surface
 * and `hand` moves the whole hand, at each second.
 */
function grip(
  { half, shape }: typeof OBJECTS[number],
  edit: (time: number) => { off?: number; along?: number; hand?: number },
): checkDigitContacts.IReading[] {
  return checkDigitContacts.measure("right", ["Thumb", "Index"], [shape], TIMES, (time) => {
    const { off = 0, along = 0, hand = 0 } = edit(time);
    return {
      prop: at(0),
      segments: [
        { bone: "rightThumbDistal", pose: at(-half - PAD + hand), shapes: [pad] },
        { bone: "rightIndexDistal", pose: at(half + PAD + off + hand, along), shapes: [pad] },
        { bone: "rightRingDistal", pose: at(0.3 + hand), shapes: [pad] },
        { bone: "leftIndexDistal", pose: at(0), shapes: [pad] },
      ],
    };
  });
}

function index(readings: readonly checkDigitContacts.IReading[]): checkDigitContacts.IReading {
  return readings.find(({ part }) => part === "Index")!;
}

function near(actual: number, expected: number): void {
  assert(Math.abs(actual - expected) <= 1e-6, `${actual} is not ${expected}`);
}

/**
 * The expected distances come from the fixture's own placement: a pad's centre
 * stands its radius off a surface whose half width is given.
 *
 * 1. A seated grip passes, with the free ring finger far away and the other
 *    hand inside the object.
 * 2. A 3 mm gap, a 3 mm penetration and a 3 mm slip are each measured on the
 *    digit that has it, at its second.
 * 3. Past the film tolerances each fails and names the digit and the second.
 */
for (const object of OBJECTS)
  describe(object.name, () => {
    test("a seated grip holds", () => {
      const readings = grip(object, () => ({}));
      assert.deepEqual(readings.map(({ part, bears }) => [part, bears]), [
        ["Thumb", true], ["Index", true], ["Ring", false],
      ]);
      near(index(readings).gap, 0);
      assert.deepEqual(checkDigitContacts.judge("fixture", readings), []);
    });

    test("a 3 mm gap, penetration and slip are measured on their digit", () => {
      const gap = grip(object, (time) => ({ off: time === 1.5 ? 0.003 : 0 }));
      near(index(gap).gap, 0.003);
      assert.equal(index(gap).gapAt, 1.5);
      near(gap.find(({ part }) => part === "Thumb")!.gap, 0);

      const sunk = grip(object, (time) => ({ off: time === 1.75 ? -0.003 : 0 }));
      near(index(sunk).least, -0.003);
      assert.match(checkDigitContacts.judge("fixture", sunk).join("\n"), /^fixture: Index sinks 0\.00\d+ m in at 1\.75 s$/);

      const slid = grip(object, (time) => ({ along: time === 2 ? 0.003 : 0 }));
      near(index(slid).slip, 0.003);
      assert.equal(index(slid).slipAt, 2);
    });

    test("a digit that opens early or slides fails by name", () => {
      const opened = checkDigitContacts.judge("fixture", grip(object, (time) => ({ off: time >= 1.75 ? 0.006 : 0 })));
      assert.match(opened.join("\n"), /Index stands 0\.00\d+ m off at 1\.75 s/);
      assert(!opened.some((failure) => failure.includes("Thumb")));
      const slid = checkDigitContacts.judge("fixture", grip(object, (time) => ({ along: time === 2 ? 0.006 : 0 })));
      assert.match(slid.join("\n"), /^fixture: Index slips 0\.00\d+ m at 2 s$/);
    });

    test("a hand that hovers 10 mm away fails while the object follows it exactly", () => {
      // The offset is constant, so the object never moves in the hand's frame
      // and a slip alone sees nothing.
      const readings = checkDigitContacts.measure("right", ["Index"], [object.shape], TIMES, (time) => ({
        prop: at(time),
        segments: [{ bone: "rightIndexDistal", pose: at(time + object.half + PAD + 0.01), shapes: [pad] }],
      }));
      near(index(readings).slip, 0);
      assert.match(checkDigitContacts.judge("fixture", readings).join("\n"), /^fixture: Index stands 0\.0\d+ m off at \S+ s$/);
    });
  });

test("a grip's declaration selects the bearing digits", () => {
  const angles = [0, 0, 0] as const;
  assert.deepEqual(checkDigitContacts.bearing({ side: "right" }), []);
  assert.deepEqual(checkDigitContacts.bearing({ side: "right", grip: "hook" }), ["Index", "Middle", "Ring", "Little"]);
  // The tucked ring finger has angles but a precision grip does not bear on it.
  assert.deepEqual(checkDigitContacts.bearing({
    side: "right", grip: "precision",
    fingers: { rightThumbDistal: angles, rightIndexDistal: angles, rightRingDistal: angles },
  }), ["Thumb", "Index"]);
});

test("a bearing digit without a collider cannot pass", () => {
  assert.throws(() => checkDigitContacts.measure("right", ["Little"], [OBJECTS[0]!.shape], TIMES, () => ({
    prop: at(0), segments: [],
  })), /right Little bears but has no collider/);
});
