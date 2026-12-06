import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareForceExchangeLowest } from "./prepareForceExchangeLowest";

describe("prepareForceExchangeLowest", () => {
  const offsets: IAutoMovieVector3[] = [
    { x: 0, y: -0.9, z: 0.1 },
    { x: 0.2, y: 0.7, z: 0 },
    { x: -0.3, y: -0.2, z: 0 },
  ];
  const path = (flown: number): IAutoMovieVector3 => ({ x: flown, y: 2 - flown, z: 0 });
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  /** Half a turn about +X: heights flip sign. */
  const FLIPPED: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

  test("reads the centre's height plus the lowest offset when unturned", () => {
    const lowest = prepareForceExchangeLowest(offsets, path, () => IDENTITY);
    for (const flown of [0, 0.25, 1]) assert.ok(Math.abs(lowest(flown) - (2 - flown - 0.9)) < 1e-12);
  });

  test("reads the highest offset, negated, when the body is upside down", () => {
    const lowest = prepareForceExchangeLowest(offsets, path, () => FLIPPED);
    assert.ok(Math.abs(lowest(0.5) - (1.5 - 0.7)) < 1e-12);
  });

  test("follows the turn as it changes with the seconds flown", () => {
    const lowest = prepareForceExchangeLowest(offsets, path, (flown: number) => (flown < 0.5 ? IDENTITY : FLIPPED));
    assert.ok(Math.abs(lowest(0.25) - (1.75 - 0.9)) < 1e-12);
    assert.ok(Math.abs(lowest(0.75) - (1.25 - 0.7)) < 1e-12);
  });
});
