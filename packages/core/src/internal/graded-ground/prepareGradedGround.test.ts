import { nclose } from "@automovie/config";
import type { IAutoMovieHeightRule } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IGradedGround } from "./IGradedGround";
import type { IGroundBed } from "./IGroundBed";
import { measureBedConflict } from "./measureBedConflict";
import { prepareGradedGround } from "./prepareGradedGround";

const noise: IAutoMovieHeightRule.INoise = {
  kind: "noise",
  seed: "0123456789abcdef",
  originX: 0,
  originZ: 0,
  mean: 2,
  amplitude: 3,
  wavelength: 20,
  octaves: 3,
  roughness: 0.5,
};

function rule(
  relief: IAutoMovieHeightRule.IGraded["relief"],
  beds: IAutoMovieHeightRule.IBed[],
): IAutoMovieHeightRule.IGraded {
  return {
    kind: "graded",
    extent: { x: 0, z: 0, width: 60, depth: 60 },
    relief,
    beds,
    tolerance: 0.05,
  };
}

function level(value: number, margin: number): IAutoMovieHeightRule.IBed {
  return {
    polygon: [
      { x: 20, z: 20 },
      { x: 30, z: 20 },
      { x: 30, z: 28 },
      { x: 20, z: 28 },
    ],
    height: { kind: "plane", originHeight: value, slopeX: 0, slopeZ: 0 },
    margin,
    cut: 0.5,
    fill: 0.25,
  };
}

/** A way that climbs by 0.2 along +X from (20, 20), 4 m wide. */
const way: IAutoMovieHeightRule.IBed = {
  polygon: [
    { x: 20, z: 18 },
    { x: 40, z: 18 },
    { x: 40, z: 22 },
    { x: 20, z: 22 },
  ],
  height: { kind: "plane", originHeight: -4, slopeX: 0.2, slopeZ: 0 },
  margin: 0,
  cut: 0.5,
  fill: 0.4,
};

describe("prepareGradedGround", (): void => {
  const flat: IAutoMovieHeightRule.IPlane = {
    kind: "plane",
    originHeight: 0,
    slopeX: 0,
    slopeZ: 0,
  };

  test("fills at its rate beyond the margin until it meets the relief", (): void => {
    const { at }: IGradedGround = prepareGradedGround(rule(flat, [level(1, 2)]));
    assert.equal(at(25, 24).value, 1);
    assert.equal(at(25, 18.5).value, 1);
    assert.ok(nclose(at(25, 16).value, 0.5, 1e-12));
    assert.equal(at(25, 10).value, 0);
    // Past a corner the verge is round: 5 m from it, 3 m beyond the margin.
    assert.ok(nclose(at(33, 32).value, 0.25, 1e-12));
  });

  test("cuts at its rate where the relief is higher", (): void => {
    const { at }: IGradedGround = prepareGradedGround(
      rule(flat, [level(-1, 0)]),
    );
    assert.equal(at(25, 24).value, -1);
    assert.ok(nclose(at(25, 19).value, -0.5, 1e-12));
    assert.equal(at(25, 17).value, 0);
  });

  test("never fills over a cut while neither bed moves the other", (): void => {
    const low: IAutoMovieHeightRule.IBed = level(-2, 0);
    const high: IAutoMovieHeightRule.IBed = {
      ...level(1, 0),
      // 3 m higher, as near as its fill of 0.25 allows.
      polygon: low.polygon.map(({ x, z }) => ({ x: x + 22, z })),
    };
    const { beds }: IGradedGround = prepareGradedGround(
      rule(flat, [low, high]),
    );
    const [sunk, raised] = beds as [IGroundBed, IGroundBed];
    assert.ok(measureBedConflict(raised, sunk).excess <= 1e-12);
    assert.ok(measureBedConflict(sunk, raised).excess <= 1e-12);
    for (let x: number = 0; x <= 60; x += 1.5)
      for (let z: number = 0; z <= 60; z += 1.5)
        assert.ok(
          raised.fill.at(x, z).value <= sunk.cut.at(x, z).value + 1e-12,
          `at ${x}, ${z}`,
        );
  });

  test("runs a sloping bed's verge as the extreme over the whole bed", (): void => {
    const { at }: IGradedGround = prepareGradedGround(
      rule({ ...flat, originHeight: -50 }, [way]),
    );
    for (const [x, z] of [
      [30, 25],
      [38, 30],
      [15, 12],
      [47, 19],
      [21, 23],
    ] as const) {
      let highest: number = -Infinity;
      for (let i: number = 0; i <= 400; ++i)
        for (let j: number = 0; j <= 80; ++j) {
          const bx: number = 20 + i / 20;
          const bz: number = 18 + j / 20;
          highest = Math.max(
            highest,
            -4 + 0.2 * bx - 0.4 * Math.hypot(x - bx, z - bz),
          );
        }
      assert.ok(nclose(at(x, z).value, highest, 1e-3), `at ${x}, ${z}`);
    }
  });

  test("gives the climb at which its own height changes", (): void => {
    const { at }: IGradedGround = prepareGradedGround(
      rule(noise, [
        level(4, 1),
        {
          ...way,
          polygon: way.polygon.map(({ x, z }) => ({ x, z: z + 25 })),
          height: { ...way.height, originHeight: -2 },
        },
      ]),
    );
    const step: number = 1e-5;
    let checked: number = 0;
    for (let x: number = 0.3; x < 60; x += 1.7)
      for (let z: number = 0.4; z < 60; z += 1.9) {
        const right: number = at(x + step, z).value;
        const left: number = at(x - step, z).value;
        const here: number = at(x, z).value;
        // A point on a bend has no single climb.
        if (Math.abs(right - 2 * here + left) > 1e-8) continue;
        assert.ok(
          nclose(at(x, z).x, (right - left) / (2 * step), 1e-4),
          `at ${x}, ${z}`,
        );
        ++checked;
      }
    assert.ok(checked > 900, `${checked} points lie off a bend`);
  });

  test("reads the climb beyond a border when asked", (): void => {
    const { at }: IGradedGround = prepareGradedGround(rule(flat, [level(1, 0)]));
    assert.equal(at(25, 20).z, 0);
    assert.ok(nclose(at(25, 20, null).z, 0.25, 1e-12));
    assert.ok(nclose(at(25, 20, null).value, 1, 1e-12));
  });
});
