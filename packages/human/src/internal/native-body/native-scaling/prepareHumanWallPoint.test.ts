import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureHumanShoulderReach } from "./measureHumanShoulderReach";
import { prepareHumanWallPoint } from "./prepareHumanWallPoint";

describe("prepareHumanWallPoint", (): void => {
  test("a stretched transverse axis carries both wall radii at material stations", (): void => {
    const reads: number[] = [];
    const axis: IAutoMovieViewAxis.IAxis = {
      at(station: number): IAutoMovieLoftSectionFrame {
        reads.push(station);
        return {
          origin: [4 + 2 * station, 20, -7],
          u: [0, 0, 1],
          v: [0, 1, 0],
        };
      },
    };
    const project: ReturnType<typeof prepareHumanWallPoint> =
      prepareHumanWallPoint(
        axis,
        (s: number): AutoMovieVector2Tuple => [s / 4, 1 + s / 8],
        {
          type: "placed",
          distanceAtZero: 0,
          preimage: (distance: number): number => distance / 2,
        },
      );
    // A point 16 mm from the base lies on material section 8. Its two
    // radii double there. At section 2 they halve and expand by 25%.
    assert.deepEqual(project([20, 16, -2]), [20, 12, 3]);
    assert.deepEqual(project([8, 24, -13]), [8, 25, -10]);
    assert.deepEqual(reads, [0, 1, 8, 2]);
  });

  test("a shifted material origin does not move a landmark onto the wrong caliper", (): void => {
    const project: ReturnType<typeof prepareHumanWallPoint> =
      prepareHumanWallPoint(
        {
          at(s: number): IAutoMovieLoftSectionFrame {
            return {
              origin: [10, 100 + 12 + 2 * s, 50],
              u: [1, 0, 0],
              v: [0, 0, 1],
            };
          },
        },
        (s: number): AutoMovieVector2Tuple => [1 + s / 10, 1],
        {
          type: "placed",
          distanceAtZero: 12,
          preimage: (distance: number): number => (distance - 12) / 2,
        },
      );
    // Material section 10 is 32 mm above the physical base at y=100.
    assert.deepEqual(project([14, 132, 55]), [18, 132, 55]);
  });

  test("reference sections reuse the supplied normal and preserve signed radii", (): void => {
    const axis: IAutoMovieViewAxis.IAxis = {
      at(station: number): IAutoMovieLoftSectionFrame {
        assert.equal(station, -2);
        return { origin: [3, 7, -1], u: [0, 1, 0], v: [1, 0, 0] };
      },
    };
    const project: ReturnType<typeof prepareHumanWallPoint> =
      prepareHumanWallPoint(axis, (): AutoMovieVector2Tuple => [3, 0.5], {
        type: "reference",
        origin: [3, 7, 1],
        tangent: [0, 0, 1],
      });
    assert.deepEqual(project([7, 5, -1]), [5, 1, -1]);
  });
});

test("shoulder reach is relative to the thorax even when world Z is zero", (): void => {
  const axes: IAutoMovieHumanSegmentFrame["axes"] = [
    [0, 0, -1], [0, 1, 0], [1, 0, 0],
  ];
  const frames: Map<string, IAutoMovieHumanSegmentFrame> = new Map([
    ["thorax", { origin: [200, 50, -10], axes }],
    ["humerus", { origin: [350, 48, 0], axes }],
  ]);
  assert.equal(measureHumanShoulderReach(frames), 150);
  frames.set("humerus", { origin: [50, 100, -4], axes });
  assert.equal(measureHumanShoulderReach(frames), -150);
  frames.set("humerus", { origin: [200, 50, 20], axes });
  assert.throws(() => measureHumanShoulderReach(frames), /nonzero/);
});
