import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanDigitRootSpec } from "../digit-roots/IHumanDigitRootSpec";
import type { IHumanDigitRay } from "./IHumanDigitRay";
import type { IHumanDistalSection } from "./IHumanDistalSection";
import { buildHumanDigitWall } from "./buildHumanDigitWall";
import { buildHumanDigits } from "./buildHumanDigits";

test("one exhausted outline switches the entire cap to a shared taper at the tangent limit", (): void => {
  // A squared radius of 16 with slope -4 reaches zero exactly 4 mm ahead.
  // Only the -u guide contracts from 6 to 4 mm. The +u guide stays at 4.
  const sections: IHumanDistalSection[] = [
    { stationMm: 6, depth: 10, breadth: 8, centre: [-1, 0] },
    { stationMm: 10, depth: 8, breadth: 8 },
  ];
  assert.equal(buildHumanDigitWall(sections, 13).tips![1]!.own, true);
  for (const pole of [14, 15])
    assert.notEqual(buildHumanDigitWall(sections, pole).tips![1]!.own, true);
  for (const pole of [10, NaN, Infinity])
    assert.ok(throwsError(() => buildHumanDigitWall(sections, pole), "pole"));
});

test("a buried root changes neither the selected limb nor the dome of a round shaft", (): void => {
  const ray: IHumanDigitRay = {
    limb: "leg",
    knuckle: true,
    dome: { lengthOverReach: 2, capRings: 10 },
    family: {
      name: "ray",
      centres: [[0, 0, 0], [30, 0, 0]],
      halves: [],
      up: [0, 1, 0],
      ...buildHumanDigitWall(
        [2, 10, 20, 27].map((stationMm: number): IHumanDistalSection =>
          ({ stationMm, depth: 8, breadth: 8 })),
        30,
      ),
    },
  };
  const root: IHumanDigitRootSpec = {
    digit: "ray",
    root: { station: -1, reach: [0.5, 1, 1, 1], bury: 5 },
    chords: [1, 1, 1, 1],
  };
  const result: ReturnType<typeof buildHumanDigits> = buildHumanDigits([ray], {
    arm: [{ ...root, root: { ...root.root, bury: 11 } }],
    leg: [root],
  });
  assert.equal(result[0]!.family.tips![0]!.tip, -6);
  // A cap with axial-to-radial ratio two on a 4 mm shaft starts at 22.
  assert.ok(nclose(result[0]!.family.tips![1]!.from, 22, 32 * Number.EPSILON));
  assert.equal(ray.family.knots[0], 2);
  assert.ok(throwsError(() => buildHumanDigits([ray], { arm: [root], leg: [] }), "no entry"));
  assert.ok(throwsError(() => buildHumanDigits([ray], { arm: [], leg: [root, root] }), "duplicate digit root"));
  assert.ok(throwsError(() => buildHumanDigits([ray, ray], { arm: [], leg: [root] }), "duplicate digit ray"));
});
