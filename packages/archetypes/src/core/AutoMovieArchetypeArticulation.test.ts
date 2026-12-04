import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeArticulation as Articulation, AutoMovieArchetypeFrame as Frame } from "../index";

const crank: IAutoMovieAffordance = {
  id: "crank",
  kind: "crank",
  frame: Frame.upright({ x: 0, y: 0, z: 0 }),
  extent: null,
  travel: 180,
};
const slider: IAutoMovieAffordance = {
  id: "slider",
  kind: "slider",
  frame: crank.frame,
  extent: null,
  travel: 2,
  reverse: 2,
  follows: { type: "ratio", id: "crank", ratio: -1 / 64, reversible: true },
};
const pedal: IAutoMovieAffordance = {
  id: "pedal",
  kind: "pedal",
  frame: Frame.upright({ x: 2, y: 1, z: 0 }),
  extent: null,
  travel: 0.5,
  rides: "crank",
};

describe("Archetype articulation", (): void => {
  test("enumerates positive, negative and zero travel and skips absent inputs", (): void => {
    assert.deepEqual([...Articulation.travels({ door: 30, lid: -5 })], [["door", 30], ["lid", -5]]);
    assert.deepEqual([...Articulation.travels({ door: undefined, lid: 0 })], [["lid", 0]]);
  });

  test("resolves a reverse-driven crank and keeps the carried pedal upright", (): void => {
    const project = Articulation.prepare("sample", { parts: [], affordances: [pedal, slider, crank] });
    const pose = project(new Map([["slider", -45 / 32], ["pedal", 0.25]]));
    assert.equal(pose.travels.get("crank"), 90);
    assert.equal(pose.travels.get("slider"), -45 / 32);

    const frame = pose.frame("pedal");
    assert.ok(frame);
    assert.ok(Math.hypot(frame.translation.x, frame.translation.y - 0.75, frame.translation.z + 2) <= 128 * Number.EPSILON);
    const { x, y, z, w } = frame.rotation;
    assert.ok(Math.hypot(x, y, z, Math.abs(w) - 1) <= 128 * Number.EPSILON);
    assert.deepEqual(project(new Map()).frame("pedal"), pedal.frame);
  });

  test("refuses two authored inputs to the same coupled degree", (): void => {
    const project = Articulation.prepare("sample", { parts: [], affordances: [slider, crank] });
    assert.throws(
      () => project(new Map([["crank", 90], ["slider", -45 / 32]])),
      { kind: "articulation", axis: "slider" },
    );
  });

  test("returns motion values independently of later reads", (): void => {
    const fixed: IAutoMovieAffordance = { id: "fixed", kind: "socket", frame: crank.frame, extent: null };
    const project = Articulation.prepare("sample", { parts: [], affordances: [pedal, crank] });
    const pose = project(new Map([["crank", 90]]));
    const before = pose.frame("pedal");
    assert.ok(before);
    const translation = { ...before.translation };
    const still = Articulation.motion(fixed, 0).translation;
    const sliding = Articulation.motion(slider, 1).rotation;
    const carried = pose.motion(pedal).translation;
    const oldX: number = carried.x;
    try {
      still.x = 5;
      sliding.w = 0;
      carried.x += 1;
      assert.equal(Articulation.motion(fixed, 0).translation.x, 0);
      assert.equal(Articulation.motion(slider, 1).rotation.w, 1);
      assert.deepEqual(pose.frame("pedal")?.translation, translation);
    } finally {
      still.x = 0;
      sliding.w = 1;
      carried.x = oldX;
    }
  });
});
