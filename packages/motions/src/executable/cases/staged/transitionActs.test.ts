import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GROUND } from "../../../internal/test/staging/GROUND";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { transitionActs } from "./transitionActs";

useStageCompiler();

const feet: readonly string[] = ["leftHeel", "rightHeel", "leftToePads", "rightToePads"];

function planted(play: IPlayedActs, site: string, times: readonly [number, ...number[]]): void {
  const mark = play.frame("a", site, times[0]).position;
  assertNear(mark.y, 0, site);
  for (const second of times)
    assertNear(distanceOf(play.frame("a", site, second).position, mark), 0, `${site} planted at ${second}`);
}

function joinedSpeed(play: Required<IPlayedActs>, moment: string): void {
  const second: number = play.second(moment);
  const index: number = play.motion.bodies.findIndex(({ id }) => id === "a");
  const speed = (side: "left" | "right") => {
    const state = play.reader.read({ second, side, rates: true }).bodies[index];
    assert.ok(state?.type === "present" && state.velocities);
    return state.velocities.subarray(0, 3);
  };
  const before = speed("left");
  const after = speed("right");
  for (const [axis, value] of before.entries())
    assertNear(after[axis]!, value, `root speed at ${moment}, axis ${axis}`, 1e-6);
}

// Initial hip height of the two-bar walker and upper arm length of the swimmer, metres.
describe.each([["f-small", 0.46, 0.25], ["m-tall", 0.52, 0.38]] as const)("Transition on %s", (size, heightAtStart, upperArm) => {
  const acts = transitionActs("a", STAGE_START);

  test("walk into run keeps the leading foot through push-off and clears the ground in flight", () => {
    const walker = placeWalker({ id: "a", legs: 2, height: heightAtStart, speed: 0.4, sole: { x: 0.09, z: 0.09 } });
    const play = playActs({ bodies: [GROUND, walker], statements: [acts.accelerate] });
    assertNear(play.second("stride/land"), 0.4, "double support");
    assertNear(play.second("stride/release"), 0.5, "single support");
    assertNear(play.second("stride/push"), 0.75, "flight begins");
    assertNear(play.second("stride/catch"), 0.9, "first running step");
    assertJoined(play, "a", [null, "foot0", "foot1"], ["stride/land", "stride/release", "stride/push", "stride/catch"]);
    joinedSpeed(play, "stride/release");
    planted(play, "foot1", [0, 0.2, 0.4, 0.45, 0.5]);
    planted(play, "foot0", [0.4, 0.45, 0.5, 0.6, 0.7, 0.75]);
    planted(play, "foot1", [0.9, 1, 1.1]);
    for (const site of ["foot0", "foot1"])
      assert.ok(play.frame("a", site, 0.825).position.y > 0, site);
    const z = (at: number): number => play.frame("a", null, at).position.z;
    assert.ok(z(0.4) < z(0.5) && z(0.5) < z(0.75) && z(0.75) < z(0.9));
  });

  test("crouch into stand rises from the hold with both feet still on their marks", () => {
    const play = playActs({ bodies: [GROUND, placeAthlete("a", size, "floor")], statements: [acts.rise] });
    assertNear(play.second("dip/lowest"), 0.9, "down");
    assertNear(play.second("dip/kept"), 1.3, "release");
    assertNear(play.second("dip/stood"), 2, "standing");
    assertJoined(play, "a", [null, ...feet], ["dip/kept", "dip/stood"]);
    joinedSpeed(play, "dip/kept");
    for (const site of feet) planted(play, site, [0, 0.9, 1.1, 1.3, 1.65, 2]);
    const height = (at: number): number => play.frame("a", null, at).position.y;
    assert.ok(height(1.3) < height(1.65) && height(1.65) < height(2));
    assertNear(height(2), height(0), "returned to full height");
  });

  test("tread into forward swim transfers the scull to alternating strokes on the same body", () => {
    const swimmer = placeAthlete("a", size, "feet");
    assert.ok(swimmer.start && swimmer.rig.type === "rig" && swimmer.rig.joints);
    const joints = swimmer.rig.joints.map((joint) =>
      joint.id === "leftLowerArm" || joint.id === "rightLowerArm"
        ? { ...joint, frame: { ...joint.frame, position: { x: 0, y: -upperArm, z: 0 } } }
        : joint,
    );
    const start = {
      ...swimmer.start, place: { ...swimmer.start.place, position: { x: 0, y: 0, z: 0 } },
      values: [{ of: "leftLowerLeg", value: 15 }, { of: "rightLowerLeg", value: 15 }],
    };
    const play = playActs({ bodies: [{ ...swimmer, start, rig: { ...swimmer.rig, joints } }], statements: acts.swim });
    assertNear(play.second("tread/end"), 1.5, "two sculls");
    assert.equal(play.second("tip/begin"), play.second("tread/end"));
    assert.equal(play.second("swim/begin"), play.second("tip/end"));
    assertNear(play.second("swim/begin"), 2.25, "horizontal");
    assertNear(play.second("swim/end"), 5.25, "two strokes");
    assertJoined(play, "a", [null, "leftPalm", "rightPalm"], ["tip/begin", "swim/begin"]);
    joinedSpeed(play, "tip/begin");
    joinedSpeed(play, "swim/begin");
    for (const joint of ["leftLowerArm", "rightLowerArm"])
      assert.ok(play.value("a", joint, 0.375, "flexion") > play.value("a", joint, 0.75, "flexion"));
    for (const time of [2.625, 4.125]) {
      assertNear(play.value("a", "leftUpperArm", time, "x"), 120, "left reach", 0.5);
      assertNear(play.value("a", "rightUpperArm", time, "x"), -20, "right recovery", 0.5);
    }
    assertNear(play.value("a", "leftLowerLeg", 2.625), 35, "left knee", 0.5);
    assertNear(play.value("a", "rightLowerLeg", 2.625), 5, "right knee", 0.5);
    assert.ok(play.frame("a", "leftPalm", 2.625).position.z > play.frame("a", "rightPalm", 2.625).position.z);
    assertNear(play.value("a", "rightUpperArm", 3.375, "x"), 120, "right reach", 0.5);
    for (const at of [0.375, 0.75, 1.5]) assertNear(play.frame("a", null, at).position.z, 0, "treads in place");
    assertNear(play.frame("a", null, 3.75).position.z, 1.25, "first stroke");
    assertNear(play.frame("a", null, 5.25).position.z, 2.25, "second stroke");
  });
});
