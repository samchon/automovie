import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerStaging } from "./AutoMovieCompilerStaging";

const location = { file: "ball.ts", line: 1, column: 1 };
const still = { x: 0, y: 0, z: 0, w: 1 };
const ball: IAutoMovieRig = {
  type: "rig", id: "ball", location, links: [{
    id: "ball",
    mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
    solids: [],
  }],
};
const falls = (id: string): IAutoMovieStaging => ({
  type: "staging", id, location, tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
  gravity: { x: 0, y: -9.81, z: 0 }, clearance: null, end: { type: "instant", id: "stop" },
  bodies: [{
    id: "ball", location, rig: { type: "reference", target: "rig", id: "ball", location },
    start: { in: { type: "world" }, place: { position: { x: 0, y: 5, z: 0 }, rotation: still } },
  }],
  statements: [{ type: "instant", id: "stop", location, at: { type: "second", second: 1 } }],
});

describe("Stagings of a session", (): void => {
  test("a declared staging and the same one used in place have one motion", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball, falls("falls")]).success);
    const declared = staging.compile({ staging: "falls" });
    const local = staging.compile({ staging: falls("falls") });
    staging.close();
    assert.ok(declared.success && local.success);
    assert.equal(declared.value.motion.digest, local.value.motion.digest);
  });

  test("a continued body starts with the state that it had", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball]).success);
    const first = staging.compile({ staging: falls("falls") });
    assert.ok(first.success);
    const { bodies: [body], ...rest } = falls("goes-on");
    assert.ok(body);
    const { start: _start, ...continued } = body;
    const second = staging.compile({
      staging: { ...rest, bodies: [continued] }, continues: { motion: first.value.motion, second: 0.5 },
    });
    staging.close();
    assert.ok(second.success);
    assert.equal(second.value.motion.interval.start, 0);
  });

  test("a name that is not declared is refused with those that are", (): void => {
    const staging = new AutoMovieCompilerStaging();
    assert.ok(staging.replace([ball, falls("falls")]).success);
    const missing = staging.compile({ staging: "rises" });
    staging.close();
    assert.ok(!missing.success);
    const [error] = missing.errors;
    assert.equal(error?.kind, "reference");
    assert.deepEqual(error?.feasible, { kind: "alternatives", values: ["falls"] });
  });
});
