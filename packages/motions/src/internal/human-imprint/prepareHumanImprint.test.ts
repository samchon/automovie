import assert from "node:assert/strict";
import type { AutoMovieCoreGroundImprint } from "@automovie/core";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionImprint,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { prepareHumanImprint } from "./prepareHumanImprint";

describe("prepareHumanImprint", () => {
  test("two foot plants press the yielding ground over their windows, and the prints stay", () => {
    const result = prepareHumanImprint({
      reader: reader(WINDOWS, { 0: { x: 0.1, y: 0, z: 0.1 }, 1: { x: 0.6, y: 0, z: 0.1 } }),
      ground: FLAT,
      material: SAND,
      contacts: [press(0, 0, 0), press(1, 0.5, 0)],
    });
    if (!result.success) throw new Error(result.errors.map(({ path, fix }) => `${path}: ${fix}`).join("\n"));
    assert.equal(result.value!.prints.length, 2);
    // Untouched before the first plant; pressed under each foot after it.
    assert.equal(result.value!.at(0.5).height(0.1, 0.1), 0);
    assert.ok(result.value!.at(10).height(0.1, 0.1) < 0);
    assert.ok(result.value!.at(10).height(0.6, 0.1) < 0);
    // Between the feet the ground is where it was.
    assert.equal(result.value!.at(10).height(0.4, 0.1), 0);
  });

  test("a rigid floor binds the same windows and leaves no print", () => {
    const result = prepareHumanImprint({
      reader: reader(WINDOWS, {}),
      ground: FLAT,
      material: { ...SAND, compliance: 0 },
      contacts: [press(0, 0, 0), press(1, 0.5, 0)],
    });
    assert.ok(result.success);
    assert.equal(result.value!.at(10).height(0.1, 0.1), 0);
  });

  test("refuses another person's window, a repeated window, a negative load, and a sole off its outline or ground", () => {
    const refused = (
      contacts: readonly IAutoMovieMotionImprint.ISupport[],
      points: Readonly<Record<number, IAutoMovieVector3 | null>> = { 0: { x: 0.1, y: 0, z: 0.1 }, 1: { x: 0.6, y: 0, z: 0.1 } },
    ): string[] => {
      const result = prepareHumanImprint({ reader: reader(WINDOWS, points), ground: FLAT, material: SAND, contacts });
      assert.equal(result.success, false);
      return result.success ? [] : result.errors.map(({ path }) => path);
    };
    assert.deepEqual(refused([{ ...press(0, 0, 0), subject: "ben" }]), ["$input.contacts[0].contact"]);
    assert.deepEqual(refused([press(1, 0.5, 0), press(0, 0, 0)]), ["$input.contacts[1].contact"]);
    assert.deepEqual(refused([press(2, 0, 0)]), ["$input.contacts[0].contact"]);
    assert.deepEqual(refused([{ ...press(0, 0, 0), load: -1 }]), ["$input.contacts[0].load"]);
    assert.deepEqual(refused([press(0, 1, 0)]), ["$input.contacts[0].outline"]);
    assert.deepEqual(refused([press(0, 0, 0)], { 0: { x: 0.1, y: 0.05, z: 0.1 } }), ["$input.contacts[0].ground"]);
    // A reader that cannot display the contact is refused, not guessed.
    assert.deepEqual(refused([press(0, 0, 0)], { 0: null }), ["$input.contacts[0].contact"]);
  });
});

/** Ann's two foot plants, and a zero-length window. */
const WINDOWS: readonly IAutoMovieMotionHumanPerformance.IPlacedContact[] = [
  placed(0, "leftFoot", 1, 2),
  placed(1, "rightFoot", 1.5, 2.5),
  placed(2, "leftFoot", 3, 3),
];

/** Level ground at height 0. */
const FLAT: IAutoMovieMotionGround = {
  height: (): number => 0,
  normal: (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 }),
};

/** A yielding ground on a grid of 1/8 m, exact in binary. */
const SAND: AutoMovieCoreGroundImprint.IMaterial = {
  compliance: 1e-6,
  depth: 0.05,
  compression: 1,
  repose: 45,
  spacing: 0.125,
};

/** A 700 N press of a window over a 1/4 m grid square at `x`, `z`. */
function press(contact: number, x: number, z: number): IAutoMovieMotionImprint.ISupport {
  return {
    subject: "ann",
    contact,
    load: 700,
    outline: [
      { x, y: 0, z },
      { x, y: 0, z: z + 0.25 },
      { x: x + 0.25, y: 0, z: z + 0.25 },
      { x: x + 0.25, y: 0, z },
    ],
  };
}

/** One of Ann's foot plants on the ground. */
function placed(
  id: number,
  part: "leftFoot" | "rightFoot",
  start: number,
  end: number,
): IAutoMovieMotionHumanPerformance.IPlacedContact {
  return {
    id,
    subject: "ann",
    occurrence: 0,
    index: id,
    start,
    end,
    contact: { part, kind: "plant", start: 0, end: 1, support: { kind: "ground" } },
  };
}

/**
 * A display reader of the windows, showing each window's contact point while
 * it is active, or none where `points` gives null or nothing.
 */
function reader(
  windows: readonly IAutoMovieMotionHumanPerformance.IPlacedContact[],
  points: Readonly<Record<number, IAutoMovieVector3 | null>>,
): IAutoMovieMotionHumanPerformance.IDisplayReader {
  const read = (time: number): IAutoMovieMotionHumanPerformance.IDisplayBatch => ({
    requestedTime: time,
    time,
    props: [],
    people: [{
      subject: "ann",
      time,
      contacts: {
        events: [],
        active: windows
          .filter(({ start, end }): boolean => start <= time && time < end)
          .map((window): IAutoMovieMotionHumanPerformance.IDisplayedContact => {
            const point: IAutoMovieVector3 | null | undefined = points[window.id];
            return {
              window,
              effector: {
                geometry: point === null || point === undefined
                  ? { type: "unavailable", reason: "unsupportedGeometry" }
                  : { type: "point", point },
              },
              support: { geometry: { type: "unavailable", reason: "missingSite" } },
            };
          }),
      },
    }],
  });
  return Object.assign(read, { contacts: windows });
}
