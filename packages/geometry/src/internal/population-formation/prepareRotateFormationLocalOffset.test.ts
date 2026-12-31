import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { watchMath } from "../test/watchMath";
import { prepareRotateFormationLocalOffset } from "./prepareRotateFormationLocalOffset";

const ROOT3: number = Math.sqrt(3);

describe("prepareRotateFormationLocalOffset", () => {
  test("turns an offset about +Y within the rounding of its angle and its products", () => {
    // The sine and the cosine of whole twelfths of a turn, known without a function.
    const turns: readonly (readonly [number, number, number])[] = [
      [0, 0, 1], [30, 0.5, ROOT3 / 2], [60, ROOT3 / 2, 0.5], [90, 1, 0], [150, 0.5, -ROOT3 / 2],
      [180, 0, -1], [210, -0.5, -ROOT3 / 2], [330, -0.5, ROOT3 / 2], [-90, -1, 0], [-240, ROOT3 / 2, -0.5],
      [750, 0.5, ROOT3 / 2],
    ];
    for (const [heading, sine, cosine] of turns)
      for (const { x, y, z } of [{ x: 3, y: 7, z: -4 }, { x: -0.1, y: 0, z: 1e-3 }, { x: 1e6, y: -2, z: 1e6 }]) {
        const actual: IAutoMovieVector3 = prepareRotateFormationLocalOffset(heading)({ x, y, z });
        const reach: number = Math.hypot(x, z);
        // Two products and a sum round by at most one epsilon of the reach, on this side and in the
        // wanted value. The angle rounds by 1.2 epsilons of itself, and the two values by one more.
        const error: number = (3 + 1.2 * Math.abs((heading * Math.PI) / 180)) * Number.EPSILON * reach;
        assert.ok(
          vclose(actual, { x: x * cosine + z * sine, y, z: z * cosine - x * sine }, error),
          `${heading} degrees gives ${JSON.stringify(actual)}`,
        );
        assert.equal(actual.y, y);
      }
  });

  test("reduces its angle once for all offsets", () => {
    for (const count of [8, 16]) {
      const offsets: IAutoMovieVector3[] = Array.from({ length: count }, (_, i) => ({ x: i, y: 1, z: 2 * i - 3 }));
      let together: IAutoMovieVector3[] = [];
      let apart: IAutoMovieVector3[] = [];
      const reductions: number = watchMath("trunc", (): void => {
        const turn = prepareRotateFormationLocalOffset(100);
        together = offsets.map((offset) => turn(offset));
      }).length;
      const control: number = watchMath("trunc", (): void => {
        apart = offsets.map((offset) => prepareRotateFormationLocalOffset(100)(offset));
      }).length;
      assert.equal(reductions, 1);
      assert.equal(control, count);
      assert.deepEqual(together, apart);
    }
  });

  test("turns by the rest of a heading whose radians have no finite product", () => {
    const heading: number = 1e308;
    const offset: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    // The remainder of binary64 numbers is exact.
    assert.deepEqual(
      prepareRotateFormationLocalOffset(heading)(offset),
      prepareRotateFormationLocalOffset(heading % 360)(offset),
    );
  });
});
