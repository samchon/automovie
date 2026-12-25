import type { IAutoMovieModelProducts } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { modelFreedoms } from "./modelFreedoms";

test("a joint leaves its axes with travel, and one that follows leaves none", (): void => {
  const joint = (id: string, ...ranges: IAutoMovieModelProducts.IAxis["range"][]): IAutoMovieModelProducts.IJoint => ({
    id, parent: null, kind: ranges.length === 1 ? "hinge" : "ball", rest: identity(), parts: [],
    axes: ranges.map((range, i) => ({ channel: `${i}`, direction: { x: 0, y: 1, z: 0 }, unit: "deg", range })),
  });
  const joints = [joint("knob", null), joint("screw", [0, 90]), joint("stay", [0, 0]), joint("wrist", [-60, 60], [0, 0], [-10, 20])];
  assert.deepEqual(modelFreedoms(joints, [
    { id: "knob" }, { id: "screw", follows: { type: "ratio", id: "knob", ratio: 2 } },
  ]), { knob: 1, screw: 0, stay: 0, wrist: 2 });
});
