import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { countEasedSteps } from "../test/countEasedSteps";
import { near } from "../test/trial/near";
import { earliestShare } from "./earliestShare";

const PEAK = 0.5;
const WAY = 40;

/** Peaks over the whole range that a step may have, with the exact middle and its neighbour. */
const PEAKS: readonly number[] = [1 / 3, 0.4, 0.5 - Number.EPSILON, 0.5, 0.6, 2 / 3];

/** Degrees within which a range counts as kept. */
const ALLOWANCE: number = 180 / Math.PI / 1000;

/** The step that is found, how far it runs on behind its target, and how many shapes were asked. */
const find = (room: number, allowance: number = ALLOWANCE, gains?: boolean, peak: number = PEAK, way: number = WAY) => {
  let asked: number = 0;
  const found = earliestShare(
    { shapeStep: (props) => { asked += 1; return AutoMovieKinematicsEasedStep.shape(props); } },
    peak, way, room, allowance, gains,
  );
  assert.ok(found.success);
  return { step: found.value, beyond: way / found.value.done - way, asked };
};

/** The least share that keeps to a room without any allowance, by halving, and the steps that this reads. */
const halve = (room: number, peak: number, way: number): { readonly share: number; readonly asked: number } => {
  let [low, high, asked] = [peak, 1, 0];
  for (;;) {
    const share: number = (low + high) / 2;
    if (share === low || share === high) return { share: high, asked };
    const found = AutoMovieKinematicsEasedStep.shape({ peak, meets: { type: "share", share } });
    assert.ok(found.success);
    asked += 1;
    if (way / found.value.done - way > room) low = share;
    else high = share;
  }
};

describe("The earliest share at which a freedom may meet its target", (): void => {
  test("it runs on as far as its room, within the allowance of a range", (): void => {
    for (const room of [0.1, 1, 10]) near(find(room).beyond, room, ALLOWANCE, `the way behind the target in a room of ${room}`);
  });

  test("without a bound it is met when the movement is fastest", (): void => {
    assert.equal(find(Infinity, 0).asked, 1);
  });

  // A movement that is fastest in its middle has gone half of its way there, so it runs on as far as it has come.
  test("one that may still gain speed takes the whole room, and what no other movement can reach without a bound", (): void => {
    const even: number = find(Infinity, 0).step.product;
    for (const room of [WAY / 2, 2 * WAY, 5 * WAY]) {
      const { step, beyond } = find(room, ALLOWANCE, true);
      near(beyond, room, ALLOWANCE, `the way behind the target in a room of ${room}`);
      assert.equal(step.product > even, room > WAY);
    }
    const { product } = find(Infinity, 0, true).step;
    assert.ok(product < 3);
    near(product, 3, 1e-5, "the product of an even gain of acceleration");
  });

  test("without any room it still arrives with a speed, which carries it no farther than the allowance", (): void => {
    const { step, beyond } = find(0);
    assert.ok(beyond <= ALLOWANCE);
    assert.ok(step.product > 0);
  });

  test("without room and allowance it is met at rest", (): void => {
    near(find(0, 0).beyond, 0, 1e-12, "the way behind the target");
  });

  test("one step is asked for the share itself, on every piece of the step and at every scale", (): void => {
    let pieces: number = 0;
    for (const way of [1e-3, 1, 40, 3000])
      for (const peak of PEAKS)
        for (const gains of [false, true])
          // From a room far inside the last piece to one that is met close to the first bend.
          for (const part of [0, 1e-9, 1e-6, 1e-3, 0.03, 0.2, 0.7, 1.4, 3, 10, 50, 300])
            for (const allowed of [1e-3, 1e-10]) {
              const [room, allowance] = [part * way, allowed * way];
              const { step, beyond, asked } = find(room, allowance, gains, peak, way);
              const label: string = JSON.stringify({ way, peak, gains, part, allowed, asked, share: step.share, beyond });
              // The step at its peak, one that gains the most, and the one that is found.
              assert.ok(asked <= 3, label);
              assert.ok(beyond <= room + allowance, label);
              // At its peak, or with the most that it can gain, it may leave a part of its room.
              if (step.share === peak || step.product > 2.999) continue;
              assert.ok(beyond >= room - allowance, label);
              pieces |= step.share < peak ? 1 : step.share < step.bends[1] ? 2 : 4;
            }
    assert.equal(pieces, 7, "a share before the peak, behind it and in the last piece");
  });

  test("without an allowance it is the least share that halving finds, for a part of its steps", (): void => {
    for (const peak of PEAKS)
      for (const room of [0.004, 0.1, 1, 7, 20]) {
        const expected = halve(room, peak, WAY);
        const { step, beyond, asked } = find(room, 0, false, peak);
        const label: string = JSON.stringify({ peak, room, asked, halved: expected.asked, share: step.share, expected: expected.share });
        // Rounding of the step hides differences of a share where it hardly goes on any more.
        near(step.share, expected.share, 4 * Number.EPSILON * WAY / room, label);
        assert.ok(beyond <= room, label);
        assert.ok(expected.asked >= 45, label);
        assert.ok(asked <= 16, label);
      }
  });

  test("the service prepares its peak once, and any other pass is asked for each step with the same result", (): void => {
    const { shape } = AutoMovieKinematicsEasedStep;
    for (const peak of PEAKS)
      for (const [room, gains] of [[0, false], [1, false], [300, true]] as const) {
        const own = countEasedSteps(peak, () =>
          earliestShare({ shapeStep: shape }, peak, WAY, room, ALLOWANCE, gains));
        assert.equal(own.steps, 1);
        let asked: number = 0;
        const other = countEasedSteps(peak, () =>
          earliestShare({ shapeStep: (props) => { asked += 1; return shape(props); } }, peak, WAY, room, ALLOWANCE, gains));
        assert.ok(asked >= 2 && asked <= 3, `${asked} steps for a peak of ${peak} and a room of ${room}`);
        assert.equal(other.steps, asked);
        assert.deepStrictEqual(own.value, other.value);
      }
  });

  test("solves the middle cubic analytically in one shape query past the peak", (): void => {
    for (const peak of PEAKS) {
      const atPeak = AutoMovieKinematicsEasedStep.shape({ peak, meets: { type: "share", share: peak } });
      assert.ok(atPeak.success);
      const midShare = (peak + atPeak.value.bends[1]) / 2;
      const atMid = AutoMovieKinematicsEasedStep.shape({ peak, meets: { type: "share", share: midShare } });
      assert.ok(atMid.success);
      const room = WAY / atMid.value.done - WAY;
      const { step, beyond, asked } = find(room, ALLOWANCE, false, peak, WAY);
      assert.ok(step.share >= step.bends[0] && step.share <= step.bends[1], `expected middle piece for peak=${peak}`);
      assert.equal(asked, 2, `peak + single direct share query for peak=${peak}`);
      near(beyond, room, ALLOWANCE, `room match for peak=${peak}`);
    }
  });
});
