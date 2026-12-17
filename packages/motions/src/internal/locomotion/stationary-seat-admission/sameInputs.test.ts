
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IInputs } from "./IInputs";
import { sameInputs } from "./sameInputs";

/** A seated lowering over 1.5 s with one ground support and a left armrest. */
const SEAT_INPUTS = (): IInputs => ({
  palmRoot: { x: 0, y: 0.9, z: 0 },
  clock: { descent: 0.25, contact: 1, duration: 1.5, stretches: true, tempo: undefined },
  lowering: {
    start: { x: 0, y: 0.9, z: 0 },
    goal: { x: 0, y: 0.5, z: -0.125 },
    feet: { left: { x: 0.1, y: 0, z: 0.25 }, right: { x: -0.1, y: 0, z: 0.25 } },
    stance: {
      left: {
        type: "planted",
        pivot: { socket: "heel", point: { x: 0.1, y: 0, z: 0.2 } },
        heading: 0,
        pitch: 5,
        roll: 0,
        toes: 2,
      },
      right: {
        type: "placed",
        placement: {
          ankle: { x: -0.1, y: 0, z: 0.25 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        contact: { x: 0, y: 0, z: 0.05 },
      },
    },
    crossing: { x: 0, y: 0.75, z: 0 },
    crossed: false,
    yaw: 0,
    turn: 0.5,
    peak: 0.75,
    final: { pitch: 5, joints: { leftUpperLeg: [90, 0, 0] } },
  },
  supports: [{ kind: "ground", height: 0 }],
  armrests: { yaw: 0, left: { x: 0.25, y: 0.625, z: 0 }, right: undefined },
  pose: {
    skeleton: "humanoid",
    root: null,
    joints: [{ bone: "leftUpperArm", flexion: 10, abduction: null, twist: 0 }],
  },
  palm: {
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { spine: [0, 0, 0] },
    digits: { leftIndex: { point: { x: 0, y: 0.5, z: 0 }, surface: "pad" } },
  },
});

describe("sameInputs", () => {
  test("accepts an equal copy, with absent and undefined optional fields alike", () => {
    const copy: IInputs = SEAT_INPUTS();
    Reflect.deleteProperty(copy.armrests, "right");
    assert.equal(sameInputs(SEAT_INPUTS(), copy), true);
  });

  test("tells every declared field apart, a signed zero included", () => {
    const changes: [string, (inputs: IInputs) => void][] = [
      ["palm root", (inputs) => (inputs.palmRoot.y += 0.01)],
      ["sole pivot", ({ lowering: { stance } }) => {
        if (stance.left.type === "planted") stance.left.pivot.socket = "ball";
      }],
      ["sole pitch", ({ lowering: { stance } }) => {
        if (stance.left.type === "planted") stance.left.pitch = 0;
      }],
      ["placed rotation", ({ lowering: { stance } }) => {
        if (stance.right.type === "placed") stance.right.placement.rotation.y = 0.1;
      }],
      ["tempo", (inputs) => (inputs.clock.tempo = 1.25)],
      ["stretches", (inputs) => (inputs.clock.stretches = false)],
      ["goal", (inputs) => (inputs.lowering.goal = { ...inputs.lowering.goal, z: -0.125 + 2 ** -40 })],
      ["foot", (inputs) => (inputs.lowering.feet.right = { x: -0.1, y: 0, z: 0.5 })],
      ["signed yaw", (inputs) => (inputs.lowering.yaw = -0)],
      ["final joint", (inputs) => (inputs.lowering.final.joints = { leftUpperLeg: [90, 0, 1] })],
      ["extra joint", (inputs) => (inputs.lowering.final.joints = { leftUpperLeg: [90, 0, 0], rightUpperLeg: [0, 0, 0] })],
      ["support frame", (inputs) => (inputs.supports = [{ kind: "ground", height: 0, frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }])],
      ["support count", (inputs) => (inputs.supports = [])],
      ["armrest", (inputs) => (inputs.armrests.right = { x: -0.25, y: 0.625, z: 0 })],
      ["pose root", (inputs) => (inputs.pose.root = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } })],
      ["pose joint", (inputs) => (inputs.pose.joints = [{ bone: "leftUpperArm", flexion: null, abduction: null, twist: 0 }])],
      ["compression", (inputs) => (inputs.pose.compression = 0.01)],
      ["palm rotation", (inputs) => (inputs.palm.rotation = { about: { x: 0, y: 0, z: 0 }, turn: { x: 0, y: 0, z: 0, w: 1 } })],
      ["digit surface", (inputs) => (inputs.palm.digits = { leftIndex: { point: { x: 0, y: 0.5, z: 0 }, surface: "tip" } })],
    ];
    for (const [field, change] of changes) {
      const changed: IInputs = SEAT_INPUTS();
      change(changed);
      assert.equal(sameInputs(SEAT_INPUTS(), changed), false, field);
      assert.equal(sameInputs(changed, SEAT_INPUTS()), false, field);
    }
  });
});
