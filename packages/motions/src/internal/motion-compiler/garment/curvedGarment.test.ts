import type { IAutoMovieGarmentHistory } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionGarmentPose as Pose } from "../../../garment/AutoMovieMotionGarmentPose";

test("a curved support keeps its radius before and after the transfer on random seeks", () => {
  let fits = 0;
  let intervals = 0;
  const result = Pose.prepare({
    subject: "sleeve", item: "shirt", material: "cotton", cut: "panel",
    topology: {
      masses: [1, 1, 1], particles: [0, 1, 2], indices: [0, 1, 2],
      panels: ["a", "a", "a"], seams: [], rims: [],
      flat: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
    },
    boundaries: [{ time: 0, support: "right" }, { time: 1, support: "both" }, { time: 3, support: "left" }],
    limit: { bytes: 1024, observations: 100 },
    fit({ time }) {
      ++fits;
      const y = time === 1 ? 1 : 0;
      const x = time === 0 ? 1 : time === 1 ? 0 : -1;
      return { success: true, value: { positions: [0, 0, 0, x, y, 0, 0, 0, 1] } };
    },
    admit(start, end) {
      ++intervals;
      const offset = start.time === 0 ? 0 : Math.PI / 2;
      return { success: true, value: (time: number): number[] => {
        const a = offset + Math.PI / 2 * (time - start.time) / (end.time - start.time);
        return [0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, 0, 1];
      } };
    },
  });
  assert.ok(result.success);
  for (const time of [1.01, 0.99, 1, 2.5, 0, 3, 0.99, 1.01]) {
    const frame: IAutoMovieGarmentHistory.IFrame = result.value.sample(time)!;
    const xyz = frame.surface.mesh.positions;
    assert.equal(frame.support, time < 1 ? "right" : time < 3 ? "both" : "left");
    assert.equal(Math.sign(xyz[3]!), Math.sign(1 - time));
    assert.ok(Math.abs(Math.hypot(xyz[3]!, xyz[4]!) - 1) <= Number.EPSILON);
  }
  assert.equal(fits, 3);
  assert.equal(intervals, 2);
});
