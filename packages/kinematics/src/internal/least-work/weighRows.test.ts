import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compareFrames } from "../statement-measuring/compareFrames";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import type { ISampledRow } from "./ISampledRow";
import { weighRows } from "./weighRows";

for (const tolerance of [1, 0.1])
  test('A level hold weighs the same tilt in any horizontal direction at ' + tolerance + ' degrees', (): void => {
    // A turn about a horizontal axis tilts the vertical through exactly that angle.
    // No yaw is requested and no yaw is present in either frame.
    const frame = { at: TRIAL_ORIGIN, columns: new Float64Array(6), drifts: true };
    const compare = (x: number, z: number, ratio: number) => {
      const rotation = AutoMovieGeometryQuaternion.prepareAxisAngle({ x, y: 0, z })(ratio * tolerance);
      const { value } = compareFrames(frame, { ...frame, at: { ...TRIAL_ORIGIN, rotation } }, null);
      const row = (part: string, index: number): ISampledRow => ({
        part, value: value[index]!, least: 0, most: 0, tolerance, unit: "deg",
        change: 0, leastRate: 0, mostRate: 0, pair: -1,
      });
      const rows = [row("turnX", 3), row("turnZ", 5)];
      const { weight } = weighRows(0, rows);
      assert.equal(weighRows(0, rows.reverse()).weight, weight);
      return { x, z, ratio, components: [value[3], value[5]], weight };
    };
    const observations = [0.8, 1.2].flatMap((ratio) => [
      compare(1, 0, ratio), compare(0, -1, ratio),
      compare(0.6, 0.8, ratio), compare(-0.8, 0.6, ratio),
    ]);
    for (const { ratio, weight } of observations)
      assert.equal(weight <= 1, ratio <= 1, JSON.stringify(observations));
  });
