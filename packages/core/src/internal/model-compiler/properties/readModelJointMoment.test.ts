import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { compileModelDeclaration } from "../compileModelDeclaration";
import { readModelJointMoment } from "./readModelJointMoment";
import { readModelJointResistance } from "./readModelJointResistance";

/**
 * A 12 kg leaf, 1 m wide and 0.1 m thick, hung by its edge, with a 3 kg knob,
 * 0.2 m across, whose spindle stands 0.9 m from the pin, and a 1 kg latch that
 * slides there.
 */
const DOOR: IAutoMovieCompiledModel = (() => {
  const result = compileModelDeclaration({
    name: "door",
    dimensions: {
      family: "door",
      values: {},
      choices: {},
      bands: {},
      figures: {},
      units: {},
    },
    parts: [
      {
        id: "frame",
        shape: { type: "box", width: 0.1, height: 2, depth: 0.1 },
        mass: 4,
      },
      {
        id: "leaf",
        shape: { type: "box", width: 1, height: 2, depth: 0.1 },
        mass: 12,
      },
      {
        id: "knob",
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        mass: 3,
      },
      {
        id: "latch",
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        mass: 1,
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "frame" } },
      { parent: { part: "frame" }, child: { part: "leaf", align: { x: "min" } } },
      {
        parent: { part: "frame", offset: { x: 0.9, z: 0.15 } },
        child: { part: "knob" },
      },
      {
        parent: { part: "frame", offset: { x: 0.9, z: -0.15 } },
        child: { part: "latch" },
      },
    ],
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: { part: "frame" },
        carries: ["leaf"],
        travel: 90,
      },
      {
        id: "spindle",
        kind: "knob",
        at: {
          part: "leaf",
          offset: { x: 0.4, z: 0.05 },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        carries: ["knob"],
        travel: 60,
      },
      {
        id: "bolt",
        kind: "slider",
        at: { part: "leaf", offset: { x: 0.4 } },
        carries: ["latch"],
        travel: 0.02,
      },
    ],
    physics: { mass: 20, material: "wood" },
  } as IAutoMovieModelDeclaration);
  assert.ok(result.success, JSON.stringify(result.success || result.errors));
  return result.value.model;
})();

function moment(id: string): number {
  const result = readModelJointMoment(DOOR, id);
  assert.ok(result.success);
  return result.value;
}

describe("readModelJointMoment", () => {
  it("adds what rides a joint to what the joint carries itself", () => {
    const leaf: number = (12 * (1 + 0.1 ** 2)) / 12 + 12 * 0.5 ** 2;
    const beside: number = (2 * 0.2 ** 2) / 12 + 0.9 ** 2 + 0.15 ** 2;
    assert.ok(nclose(moment("hinge"), leaf + (3 + 1) * beside, 1e-12));
  });

  it("reads a joint about its own axis, without what carries it", () => {
    assert.ok(nclose(moment("spindle"), (3 * 2 * 0.2 ** 2) / 12, 1e-12));
  });

  it("refuses a joint that slides and a name that is no joint", () => {
    for (const id of ["bolt", "gate"]) {
      const result = readModelJointMoment(DOOR, id);
      assert.ok(!result.success);
      const { feasible } = result.errors[0]!;
      assert.ok(feasible?.kind === "alternatives");
      assert.deepEqual(feasible.values, ["hinge", "spindle"]);
    }
  });

  it("refuses and names every moving part without a declared mass", () => {
    const { knob: _, leaf: __, ...masses } = DOOR.masses;
    const read = (joint: string) =>
      readModelJointMoment({ ...DOOR, masses }, joint);
    const hinge = read("hinge");
    assert.ok(!hinge.success);
    // The knob only rides the leaf, and is missed all the same.
    assert.deepEqual(
      hinge.errors.map(({ value }) => value),
      ["leaf", "knob"],
    );
    const { frame: ___, ...unframed } = DOOR.masses;
    // The frame stands still, so its mass is not asked for.
    assert.ok(
      readModelJointMoment({ ...DOOR, masses: unframed }, "hinge").success,
    );
  });

  it("refuses a joint whose parts weigh nothing", () => {
    const masses = { frame: 4, leaf: 0, knob: 0, latch: 0 };
    assert.ok(!readModelJointMoment({ ...DOOR, masses }, "hinge").success);
  });
});

describe("readModelJointResistance", () => {
  it("turns a pull at a site into a torque over its distance from the axis", () => {
    // The spindle stands 0.9 m along the leaf and 0.05 m before it.
    const result = readModelJointResistance(DOOR, "hinge", {
      force: 20,
      at: "spindle",
    });
    assert.ok(result.success);
    assert.equal(result.value.inertia, moment("hinge"));
    assert.ok(
      nclose(result.value.frictionTorque, 20 * Math.hypot(0.9, 0.05), 1e-12),
    );
  });

  it("refuses an unknown site and a force that is none", () => {
    const result = readModelJointResistance(DOOR, "hinge", {
      force: NaN,
      at: "gate",
    });
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ axis }) => axis),
      ["at", "force"],
    );
  });
});
