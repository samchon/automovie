import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { CarrySolidBlendRailV2 } from "./CarrySolidBlendRailV2";
import { carrySolidBlendRailDirection } from "./carrySolidBlendRailDirection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("carrySolidBlendRailDirection", () => {
  // A plane chart whose phase runs at 2 mm per radian.
  const jet: IAutoMovieSolidSurface.IJet = { p: [0, 0, 0], u: [1, 0, 0], v: [0, 2, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] };
  const jets: IAutoMovieSolidSurface.IJet[] = [jet, jet, jet, jet];
  const close = (actual: readonly number[], expected: readonly number[]): void =>
    actual.forEach((x: number, k: number): void => assert.ok(Math.abs(x - expected[k]!) < 1e-12, `${k}: ${x} vs ${expected[k]}`));

  test("scales each traced direction to span its local width in space", () => {
    // A unit phase step spans 2 mm, so a 4 mm width takes 2 radians.
    const across = carrySolidBlendRailDirection([[0, 1], [0, 1], [0, 1], [0, 1]], jets, [4, 4, 4, 4]);
    assert.ok(across !== null);
    close(across!.at(1).p, [0, 2]);
    close(across!.bounds, [0, 0]);
  });

  test("bounds the station component of the scaled field", () => {
    const directions: CarrySolidBlendRailV2[] = [[3, 0], [1, 0], [3, 0], [1, 0]];
    const across = carrySolidBlendRailDirection(directions, jets, [1, 1, 1, 1]);
    assert.ok(across !== null);
    // Unit station steps span 1 mm, so every scaled station component is 1.
    close(across!.bounds, [1, 1]);
  });

  test("reads null for a zero width or a vanished direction", () => {
    assert.equal(carrySolidBlendRailDirection([[0, 1], [0, 1], [0, 1], [0, 1]], jets, [4, 0, 4, 4]), null);
    assert.equal(carrySolidBlendRailDirection([[0, 1], [0, 0], [0, 1], [0, 1]], jets, [4, 4, 4, 4]), null);
  });
});
