import { AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frameOfLink } from "../frame-moving/frameOfLink";
import { sweepScene } from "../statement-measuring/sweepScene";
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
import { stateProblem } from "./stateProblem";

const ACROSS = 0.588;

test("the radial height limit is attainable for a straight two-bar leg", () => {
  const length = 1.016;
  const limit = Math.sqrt(length * length - ACROSS * ACROSS);
  assert.ok(limit > 0.828 && limit < 0.829);
  for (const y of [0.872, 0.829, limit]) {
    const rig = drawChain("leg", [{ length: length / 2 }, { length: length / 2 }]);
    const stated = stateBodies({
      bodies: [{ rig, fixed: true, values: [{ of: "joint-1", value: AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(ACROSS, y)) }] }],
      statements: [wishFrame({ id: "reach", of: onBody("leg", "tip"), hold: { y, z: ACROSS } })],
    });
    const solved = acceptStaged(solvePose(askPose(stated)));
    assert.deepEqual(solved.answers.map(({ part }) => part).sort(), ["y", "z"]);
    // Rounding to 829 mm puts the mark outside the radius, but still
    // within the original millimetre. At 872 mm neither condition holds.
    for (const answer of solved.answers) assert.equal(answer.outcome.type === "met", y !== 0.872);
    const [hip, knee] = solved.pose.bodies[0]!.values;
    const a = AutoMovieGeometryMath.radians(hip!);
    const b = AutoMovieGeometryMath.radians(hip! + knee!);
    const dy = y - length * (AutoMovieGeometryMath.cos(a) + AutoMovieGeometryMath.cos(b)) / 2;
    const dz = ACROSS - length * (AutoMovieGeometryMath.sin(a) + AutoMovieGeometryMath.sin(b)) / 2;
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(dy, dz) - (AutoMovieGeometryMath.hypot(y, ACROSS) - length)) < 1e-6);
  }
});

test("a flat forefoot at the ball limit leaves less reach than the sum of the bars", () => {
  const h = 1.75;
  const rig = createPersonRig(h, 70);
  const foot = 0.152 * h;
  const lift = 80;
  const c = AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(lift));
  const s = AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(lift));
  // The toe patch stays level. Subtract its height and rotate the
  // ankle-to-ball offset back to find the ankle the leg has to reach.
  const drop = (height: number) => height - 0.012 * h - 0.027 * h * c - 0.48 * foot * s;
  const ahead = (lead: number) => -ACROSS + lead + 0.027 * h * s - 0.48 * foot * c;
  const length = (0.245 + 0.246) * h;
  const across = -0.0955 * h;
  const toe = rig.sites!.find(({ id }) => id === "rightToes")!;
  assert.equal(toe.on.type, "link");
  for (const height of [0.872, 0.829]) {
    const radial = AutoMovieGeometryMath.hypot(drop(height), ahead(0)) - length;
    assert.ok(radial > 0.018);
    // The hip extends backwards at negative x. At its limit, aim the
    // shank from that knee at the ankle. This is a reachable upper bound
    // on the remaining distance, not a starting pose given to the solve.
    const down = drop(height) - 0.245 * h * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(30));
    const back = -ahead(0) - 0.245 * h * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(30));
    const knee = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(back, down)) - 30;
    assert.ok(knee > 0 && knee <= 150 && knee + 30 - lift >= -50 && knee + 30 - lift <= 39);
    const upper = AutoMovieGeometryMath.hypot(down, back) - 0.246 * h;
    const stated = stateBodies({
      bodies: [{
        rig, fixed: true,
        place: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: ACROSS } },
        values: [
          { of: "rightHip", axis: "x", value: -25 },
          { of: "rightKnee", axis: "bend", value: 20 },
          { of: "rightAnkle", axis: "lift", value: -35 },
          { of: "rightBall", axis: "lift", value: lift },
        ],
      }],
      statements: [
        wishFrame({ id: "flat", of: onBody("person", "rightForefoot"), rank: 1, hold: { turnX: 0 } }),
        wishFrame({ id: "mark", of: onBody("person", "rightToes"), rank: 2, hold: { y: 0, z: 0 } }),
      ],
    });
    const resolved = stated.staging.bodies[0]!.rig;
    const axis = (of: string, key: string) => resolved.coordinates.findIndex((one) => one.of === of && one.axis === key);
    const hip = axis("rightHip", "x");
    const bend = axis("rightKnee", "bend");
    const ankle = axis("rightAnkle", "lift");
    const ball = axis("rightBall", "lift");
    assert.ok(Math.min(hip, bend, ankle, ball) >= 0);
    const props = askPose({ ...stated, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(hip, bend, ankle) }] });
    const solved = acceptStaged(solvePose(props));
    const values = solved.pose.bodies[0]!.values;
    const frames = sweepScene(stateProblem(props).ground, solved.pose, []).placing.links[0]!.frames;
    const forefoot = resolved.links.findIndex(({ id }) => id === "rightForefoot");
    const point = AutoMovieGeometryRigidTransform.preparePoint(frameOfLink(frames, forefoot))(toe.on.frame.position);
    const residual = AutoMovieGeometryMath.hypot(point.y, point.z);
    const detail = JSON.stringify({ height, residual, point, hip: values[hip], knee: values[bend], ankle: values[ankle], answers: solved.answers });
    assert.equal(values[ball], lift, detail);
    assert.ok(values[hip]! >= -30 && values[hip]! <= -29.9 && values[bend]! >= 0 && values[bend]! <= 150, detail);
    assert.ok(values[ankle]! >= -50 && values[ankle]! <= 39 && Math.abs(point.x - across) < 1e-12, detail);
    assert.ok(solved.answers.some(({ statement, outcome }) => statement === stated.numbers.get("flat") && outcome.type === "met"), detail);
    assert.ok(residual >= radial - 0.001 && residual <= upper + 0.001, detail);
    const answers = solved.answers.filter(({ statement }) => statement === stated.numbers.get("mark"));
    assert.deepEqual(answers.map(({ part }) => part).sort(), ["y", "z"], detail);
    for (const { part, outcome } of answers) {
      const miss = Math.abs(part === "y" ? point.y : point.z);
      assert.equal(outcome.type === "met", miss <= 0.001, detail);
      if (outcome.type === "nearest") assert.ok(Math.abs(outcome.remains.value - miss) <= 1e-10, detail);
    }
  }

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
