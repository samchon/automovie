import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanEdgeRescue } from "@automovie/interface";

import { humanEdgeRescueRescue } from "./humanEdgeRescueRescue";

describe("humanEdgeRescueRescue", () => {
  test("pairs rescuer and faller partner subjects symmetrically across shared edge-rescue scene parameters", () => {
    assert.equal(humanEdgeRescueRescue.name, "rescue");
    assert.deepEqual(humanEdgeRescueRescue.roles, ["rescuer", "faller"]);

    const scene: IAutoMovieMotionHumanEdgeRescue.IScene = {
      ledge: "cliff",
      edge: "lip",
      along: 0.4,
      hold: 1.1,
      reach: 0.12,
      outcome: "caught",
    };
    const cast = { rescuer: "hero", faller: "climber" } as const;

    const rescuerAct = humanEdgeRescueRescue.act("rescuer", scene, cast);
    const fallerAct = humanEdgeRescueRescue.act("faller", scene, cast);

    assert.equal(rescuerAct.name, "edgeRescue");
    assert.deepEqual(rescuerAct.params, {
      ...scene,
      role: "rescuer",
      partner: "climber",
    });
    assert.equal(fallerAct.name, "edgeRescue");
    assert.deepEqual(fallerAct.params, {
      ...scene,
      role: "faller",
      partner: "hero",
    });
  });
});
