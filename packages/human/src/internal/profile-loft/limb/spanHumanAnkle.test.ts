import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_LIMB_DIRECTIONS } from "./HUMAN_LIMB_DIRECTIONS";
import { spanHumanAnkle } from "./spanHumanAnkle";

test.each([0, -17, 8, 22])("the ankle jaws follow a narrow axis at %i degrees", (turn) => {
  // An ellipse's least breadth is twice the minor radius, whatever its bearing.
  for (const width of [40, 70, 98]) {
    const section = Array.from({ length: 360 }, (_, i) => {
      const angle = (i - turn) * Math.PI / 180;
      return width / (2 * AutoMovieGeometryMath.hypot(AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle) / 1.25));
    });
    const actual = spanHumanAnkle(section);
    assert.ok(humanApproximation.size(actual, width), `${actual} for ${width}`);
  }
});

test("the ankle jaws read each drawing column once from the existing section", () => {
  const reads: number[] = [];
  const section = new Proxy(Array<number>(360).fill(30), {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) reads.push(Number(key));
      return Reflect.get(target, key, receiver);
    },
  });
  assert.ok(humanApproximation.size(spanHumanAnkle(section), 60));
  assert.deepEqual(reads.sort((a, b) => a - b), HUMAN_LIMB_DIRECTIONS.map(Math.round));
});

test("the ankle jaws stop beside the bones where a free leg would let them reach into the instep", () => {
  const section = Array.from({ length: 360 }, (_, i) => {
    const angle = i * Math.PI / 180;
    return 1 / AutoMovieGeometryMath.hypot(AutoMovieGeometryMath.cos(angle) / 40, AutoMovieGeometryMath.sin(angle) / 30);
  });
  // The shortest admitted projection touches the ellipse at a jaw angle of 22 degrees.
  const angle = 22 * Math.PI / 180;
  const projected = 2 * AutoMovieGeometryMath.hypot(40 * AutoMovieGeometryMath.cos(angle), 30 * AutoMovieGeometryMath.sin(angle));
  assert.ok(humanApproximation.size(spanHumanAnkle(section), projected));
});
