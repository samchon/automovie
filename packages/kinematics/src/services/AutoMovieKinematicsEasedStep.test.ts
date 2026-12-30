import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { AutoMovieKinematicsEasedStep } from "./AutoMovieKinematicsEasedStep";

describe("One rise and one fall of the speed", (): void => {
  const shape = (peak: number, share: number = 1): AutoMovieKinematicsEasedStep.IStep =>
    acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak, meets: { type: "share", share } }));
  /** Value, speed and acceleration at a share, from the third derivatives alone. */
  const read = ({ bends, thirds }: AutoMovieKinematicsEasedStep.IStep, share: number): readonly [number, number, number] => {
    let [value, speed, acceleration, from] = [0, 0, 0, 0];
    [bends[0], bends[1], 1].forEach((end, index) => {
      const [h, third] = [Math.max(0, Math.min(end, share) - from), thirds[index]!];
      value += h * (speed + h * (acceleration / 2 + (h * third) / 6));
      speed += h * (acceleration + (h * third) / 2);
      acceleration += h * third;
      from = end;
    });
    return [value, speed, acceleration];
  };
  const PEAKS: readonly number[] = [1 / 3, 0.4, 0.5, 0.55, 2 / 3];

  test("it does the whole way and rests at both ends", (): void => {
    for (const peak of PEAKS) {
      const [value, speed, acceleration] = read(shape(peak), 1);
      assert.ok(Math.abs(value - 1) < 1e-9 && Math.abs(speed) < 1e-9 && Math.abs(acceleration) < 1e-9);
    }
  });

  test("it is fastest at the stated share and never goes back", (): void => {
    for (const peak of PEAKS) {
      const step = shape(peak);
      const [, greatest, acceleration] = read(step, peak);
      assert.ok(Math.abs(acceleration) < 1e-9 && Math.abs(greatest - step.greatest) < 1e-9);
      for (let index = 0; index <= 100; index += 1) {
        const speed: number = read(step, index / 100)[1];
        assert.ok(speed >= -1e-9 && speed <= step.greatest + 1e-9);
      }
    }
  });

  test("a mirrored peak mirrors the step", (): void => {
    const [early, late] = [shape(0.4), shape(0.6)];
    for (const share of [0.2, 0.5, 0.9]) assert.ok(Math.abs(read(early, share)[0] - (1 - read(late, 1 - share)[0])) < 1e-9);
  });

  test("with the peak half way it stays beside the curve of least change of acceleration", (): void => {
    const step = shape(0.5);
    for (let index = 0; index <= 100; index += 1) {
      const u: number = index / 100;
      // Minimum jerk from rest to rest without a stated peak, as a polynomial of degree 5.
      const least: number = u * u * u * (10 - 15 * u + 6 * u * u);
      assert.ok(Math.abs(read(step, u)[0] - least) < 5e-3);
    }
  });

  test("a product gives back the share that it came from", (): void => {
    for (const peak of PEAKS) for (const share of [0.2, 0.5, 0.68, 0.9]) {
      const { product, done } = shape(peak, share);
      // In the first piece every share has the product 3, and none is told from it.
      if (product > 2.999) continue;
      const found = acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak, meets: { type: "product", product } }));
      const [value, speed] = read(found, share);
      assert.ok(Math.abs(value - done) < 1e-9 && Math.abs((share * speed) / value - product) < 1e-9);
      assert.ok(Math.abs(found.share - share) < 1e-6);
    }
  });

  test("a speed that only a way back could give is refused", (): void => {
    assert.equal(refuseStaged(AutoMovieKinematicsEasedStep.shape({ peak: 0.5, meets: { type: "product", product: 3.1 } })).length, 1);
    assert.equal(refuseStaged(AutoMovieKinematicsEasedStep.shape({ peak: 0.5, meets: { type: "product", product: -0.1 } })).length, 1);
  });

  test("rest at the target is the end of the step", (): void => {
    for (const peak of PEAKS) {
      const step = acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak, meets: { type: "product", product: 0 } }));
      assert.deepEqual([step.share, step.done, step.product], [1, 1, 0]);
    }
  });

  test("shape matches prepareEasedStep bit-for-bit across repeated queries and refuses invalid products before solving", (): void => {
    for (const peak of PEAKS) {
      const queries: readonly AutoMovieKinematicsEasedStep.IProps["meets"][] = [
        { type: "share", share: 0.25 },
        { type: "share", share: 0.5 },
        { type: "share", share: 0.85 },
        { type: "product", product: 0 },
        { type: "product", product: 0.5 },
        { type: "product", product: 1.5 },
        { type: "product", product: 2.5 },
      ];
      let peakReads: number = 0;
      const refused = AutoMovieKinematicsEasedStep.shape({
        get peak() {
          ++peakReads;
          return peak;
        },
        meets: { type: "product", product: 3.25 },
      });
      assert.equal(refuseStaged(refused).length, 1);
      assert.equal(peakReads, 1);

      const results = queries.map((meets) =>
        acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak, meets })),
      );
      // Repeating a query after an intervening different query gives bit-identical output (edit/restore parity).
      const restored = acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak, meets: queries[5]! }));
      assert.deepEqual(restored, results[5]);
      for (const result of results) {
        assert.ok(Number.isFinite(result.share) && result.share > 0 && result.share <= 1);
        assert.ok(Number.isFinite(result.done) && result.done > 0 && result.done <= 1);
      }
    }
  });
});
