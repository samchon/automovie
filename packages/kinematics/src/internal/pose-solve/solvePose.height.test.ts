import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { bendSeatedLeg } from "../test/trial/bendSeatedLeg";
import { createPersonRig } from "../test/trial/createPersonRig";
import { meetAt } from "../test/trial/meetAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { solvePose } from "./solvePose";

const ACROSS = 0.588;

test("the radial height limit is attainable for a straight two-bar leg", () => {
  const length = 1.016;
  const limit = Math.sqrt(length * length - ACROSS * ACROSS);
  assert.ok(limit > 0.828 && limit < 0.829);
  for (const y of [0.872, 0.829, limit]) {
    const rig = drawChain("leg", [{ length: length / 2 }, { length: length / 2 }]);
    const stated = stateBodies({
      bodies: [{ rig, fixed: true, values: [{ of: "joint-1", value: M.degrees(M.atan2(ACROSS, y)) }] }],
      statements: [wishFrame({ id: "reach", of: onBody("leg", "tip"), hold: { y, z: ACROSS } })],
    });
    const solved = acceptStaged(solvePose(askPose(stated)));
    assert.equal(solved.answers.length, 1);
    // Rounding to 829 mm puts the mark outside the radius, but still
    // within the original millimetre. At 872 mm neither condition holds.
    assert.equal(solved.answers[0]!.outcome.type === "met", y !== 0.872);
    const [hip, knee] = solved.pose.bodies[0]!.values;
    const a = M.radians(hip!);
    const b = M.radians(hip! + knee!);
    const dy = y - length * (M.cos(a) + M.cos(b)) / 2;
    const dz = ACROSS - length * (M.sin(a) + M.sin(b)) / 2;
    assert.ok(Math.abs(M.hypot(dy, dz) - (M.hypot(y, ACROSS) - length)) < 1e-6);
  }
});

test("a flat forefoot at the ball limit leaves less reach than the sum of the bars", () => {
  const h = 1.75;
  const rig = createPersonRig(h, 70);
  const foot = 0.152 * h;
  const lift = 80;
  const c = M.cos(M.radians(lift));
  const s = M.sin(M.radians(lift));
  // The toe patch stays level. Subtract its height and rotate the
  // ankle-to-ball offset back to find the ankle the leg has to reach.
  const drop = (height: number) => height - 0.012 * h - 0.027 * h * c - 0.48 * foot * s;
  const ahead = (lead: number) => -ACROSS + lead + 0.027 * h * s - 0.48 * foot * c;
  const length = (0.245 + 0.246) * h;
  for (const height of [0.872, 0.829])
    assert.ok(M.hypot(drop(height), ahead(0)) > length + 0.018);

  // Changing the horizontal lead instead gives legal poses even with the
  // same ball angle. Check them at the original site on the articulated foot.
  for (const correction of [0.08, 0.124, 0.228]) {
    const hipHeight = 0.829;
    const { hip, knee, ankle } = bendSeatedLeg(h, drop(hipHeight), ahead(correction));
    assert.ok(hip >= -30 && hip <= 120 && knee >= 0 && knee <= 150);
    assert.ok(ankle - lift >= -50 && ankle - lift <= 39);
    const stated = stateBodies({
      bodies: [{
        rig, fixed: true,
        place: { ...TRIAL_ORIGIN, position: { x: 0, y: hipHeight, z: ACROSS - correction } },
        values: [
          { of: "rightHip", axis: "x", value: hip },
          { of: "rightKnee", axis: "bend", value: knee },
          { of: "rightAnkle", axis: "lift", value: ankle - lift },
          { of: "rightBall", axis: "lift", value: lift },
        ],
      }],
      statements: [meetAt("toes", spanOf(atMoment("start")),
        offsetFrom(TRIAL_WORLD, { x: -0.0955 * h, y: 0, z: 0 }), onBody("person", "rightToes"))],
    });
    const solved = acceptStaged(solvePose(askPose(stated)));
    assert.equal(solved.rounds, 0);
    assert.ok(solved.answers.length > 0 && solved.answers.every(({ outcome }) => outcome.type === "met"));
    assert.deepEqual(solved.pose.bodies[0]!.values, stated.pose.bodies[0]!.values);
  }
});
