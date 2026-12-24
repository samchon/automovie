import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieHumanTongueMotion,
  IAutoMovieVisemeJoint,
} from "@automovie/interface";

import type { IHumanJawRig } from "./IHumanJawRig";
import { humanVisemeJoints } from "./humanVisemeJoints";

const MOTIONS: IAutoMovieHumanTongueMotion[] = [
  { field: "curl", direction: 1, joint: "tongueTip", flexion: 30, abduction: 0, twist: 0, translation: { x: 0, y: 0.001, z: 0 } },
  { field: "curl", direction: -1, joint: "tongueTip", flexion: -20, abduction: 0, twist: 0, translation: { x: 0, y: 0, z: 0 } },
  { field: "height", direction: 1, joint: "tongueTip", flexion: 4, abduction: 0, twist: 0, translation: { x: 0, y: 0.002, z: 0 } },
  { field: "height", direction: 1, joint: "tongueBody", flexion: -6, abduction: 0, twist: 0, translation: { x: 0, y: 0.003, z: 0 } },
  { field: "height", direction: -1, joint: "tongueBody", flexion: 5, abduction: 0, twist: 0, translation: { x: 0, y: -0.003, z: 0 } },
];

const JAWS: IHumanJawRig.IMotion[] = [
  {
    channel: "viseme_aa",
    flexion: 12,
    abduction: 0.5,
    twist: -0.25,
    rotation: [0, 0, 0, 1],
    residual: [0, 0, 0],
    incisorShift: [0, 0, 0],
  },
];

describe("humanVisemeJoints", (): void => {
  const joints: IAutoMovieVisemeJoint[] = humanVisemeJoints(
    JAWS,
    [
      {
        viseme: "DD",
        pose: { curl: 0.5, height: -0.25 },
        contact: { point: "tip", place: "ridge", estimate: false },
        target: [0, 0, 0],
        reached: [0, 0, 0],
      },
    ],
    MOTIONS,
    new Map([["viseme_aa", {
      joint: "tongueBase", flexion: 0, abduction: 0, twist: 0, translation: { x: 0.006, y: -0.002, z: 0 },
    }]]),
  );

  test("turns the jaw by each viseme's jaw motion", (): void => {
    const jaw: IAutoMovieVisemeJoint = joints[0]!;
    assert.equal(jaw.viseme, "aa");
    assert.equal(jaw.joint, "jaw");
    assert.ok(Math.abs(jaw.flexion - 12) <= 1e-12);
    assert.ok(Math.abs(jaw.abduction - 0.5) <= 1e-12);
    assert.ok(Math.abs(jaw.twist + 0.25) <= 1e-12);
    assert.equal(jaw.translation, undefined);
  });

  test("slides the tongue's base with the viseme's jaw", (): void => {
    assert.deepEqual(joints[1], {
      viseme: "aa", joint: "tongueBase", flexion: 0, abduction: 0, twist: 0, translation: { x: 0.006, y: -0.002, z: 0 },
    });
  });

  test("sums each field's motions of its sign at its magnitude per helper, as the pose reader does", (): void => {
    const tip = joints.find((j) => j.viseme === "DD" && j.joint === "tongueTip")!;
    assert.ok(Math.abs(tip.flexion - 15) <= 1e-12);
    assert.ok(Math.abs(tip.translation!.y - 0.0005) <= 1e-12);
    const body = joints.find((j) => j.viseme === "DD" && j.joint === "tongueBody")!;
    assert.ok(Math.abs(body.flexion - 1.25) <= 1e-12);
    assert.ok(Math.abs(body.translation!.y + 0.00075) <= 1e-12);
    assert.equal(joints.length, 4);
  });
});
