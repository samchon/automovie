import { nclose } from "@automovie/config";
import type { IAutoMovieHeightRule } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IGroundBed } from "./IGroundBed";
import { measureBedConflict } from "./measureBedConflict";
import { prepareGroundBed } from "./prepareGroundBed";

function bed(
  corners: readonly (readonly [number, number])[],
  height: readonly [origin: number, x: number, z: number],
  margin: number,
  cut: number,
  fill: number,
): IAutoMovieHeightRule.IBed {
  return {
    polygon: corners.map(
      ([x, z]: readonly [number, number]): IAutoMovieHeightRule.IBedCorner => ({
        x,
        z,
      }),
    ),
    height: {
      kind: "plane",
      originHeight: height[0],
      slopeX: height[1],
      slopeZ: height[2],
    },
    margin,
    cut,
    fill,
  };
}

const pad = (value: number, margin: number): IAutoMovieHeightRule.IBed =>
  bed(
    [
      [0, 0],
      [10, 0],
      [10, 6],
      [0, 6],
    ],
    [value, 0, 0],
    margin,
    0.5,
    0.5,
  );

/** The greatest excess over a fine grid of the other bed's places. */
function scan(one: IGroundBed, other: IGroundBed): number {
  const [a, b, , d] = other.polygon;
  let worst: number = -Infinity;
  for (let i: number = 0; i <= 200; ++i)
    for (let j: number = 0; j <= 200; ++j) {
      const x: number =
        a!.x + ((b!.x - a!.x) * i + (d!.x - a!.x) * j) / 200;
      const z: number =
        a!.z + ((b!.z - a!.z) * i + (d!.z - a!.z) * j) / 200;
      const plane: number = other.plane(x, z).value;
      worst = Math.max(
        worst,
        one.fill.at(x, z).value - plane,
        plane - one.cut.at(x, z).value,
      );
    }
  return worst;
}

describe("measureBedConflict", (): void => {
  test("measures how far a verge runs past a near bed", (): void => {
    const low: IAutoMovieHeightRule.IBed = {
      ...pad(0, 0),
      polygon: pad(0, 0).polygon.map(({ x, z }) => ({ x: x + 14, z })),
    };
    // 4 m apart less a 1 m margin: a fill of 0.5 falls by 1.5 m.
    assert.ok(
      nclose(
        measureBedConflict(prepareGroundBed(pad(2, 1)), prepareGroundBed(low))
          .excess,
        0.5,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        measureBedConflict(prepareGroundBed(low), prepareGroundBed(pad(2, 1)))
          .excess,
        // The lower pad's cut climbs by 2 m up to the pad itself.
        0,
        1e-12,
      ),
    );
  });

  test("finds the greatest excess wherever it lies on a sloping bed", (): void => {
    const others: readonly IAutoMovieHeightRule.IBed[] = [
      // Beside the pad, climbing along it.
      bed([[-20, 9], [30, 9], [30, 12], [-20, 12]], [1, 0.2, 0], 0, 0.5, 0.5),
      // Through the pad's corner.
      bed([[8, 4], [20, 16], [18, 18], [6, 6]], [0.5, 0.1, 0.1], 0, 0.5, 0.5),
      // Across its margin only.
      bed([[-6, -4], [16, -4], [16, -1.2], [-6, -1.2]], [1.1, 0.03, -0.05], 0, 0.5, 0.5),
      // Around the margin, its lowest place over open ground.
      bed([[-9, -9], [19, -9], [19, 15], [-9, 15]], [2, 0.1, 0.2], 0, 0.5, 0.5),
    ];
    for (const margin of [0, 2])
      for (const value of [0, 1, 3])
        for (const other of others)
          for (const [one, two] of [
            [pad(value, margin), other],
            [other, pad(value, margin)],
          ] as const) {
            const a: IGroundBed = prepareGroundBed(one);
            const b: IGroundBed = prepareGroundBed(two);
            const { excess } = measureBedConflict(a, b);
            const scanned: number = scan(a, b);
            assert.ok(excess >= scanned - 1e-9, `${excess} under ${scanned}`);
            // A verge falls by 0.5 over the slope of its own bed, and no place lies farther
            // from the scan's grid than half the diagonal of one of its cells.
            const [from, along, , across] = b.polygon;
            const steepest: number =
              0.5 +
              Math.hypot(one.height.slopeX, one.height.slopeZ) +
              Math.hypot(two.height.slopeX, two.height.slopeZ);
            const nearest: number =
              Math.hypot(
                along!.x - from!.x,
                along!.z - from!.z,
                across!.x - from!.x,
                across!.z - from!.z,
              ) / 400;
            // Beds that keep their heights say no more than that.
            assert.ok(
              excess <= Math.max(0, scanned) + steepest * nearest,
              `${excess} over ${scanned}`,
            );
          }
  });
});
