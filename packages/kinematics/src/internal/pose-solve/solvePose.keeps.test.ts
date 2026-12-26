import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieStagingValue } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { supportRig } from "../test/support/supportRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { solvePose } from "./solvePose";

/** Metres from a hip to its ankle at full stretch. */
const LEG: number = 0.875;

/** Lead the pelvis of a body whose feet stay to a place or an attitude, and tell its root. */
function lead(legs: Readonly<Record<"left" | "right", readonly [hip: number, knee: number]>>, wanted: IAutoMovieRigidTransform, turn: boolean): IAutoMovieRigidTransform {
  const rig = supportRig();
  const stated = stateBodies({
    bodies: [{
      rig, place: { position: { x: 0, y: 1, z: 0 }, rotation: Q.identity() },
      values: Object.entries(legs).flatMap(([side, [hip, knee]]): IAutoMovieStagingValue[] =>
        [{ of: side + "Thigh", axis: "x", value: hip }, { of: side + "Shank", axis: "x", value: knee }]),
    }],
    statements: [{
      type: "addition", id: "leads", ramp: 0, during: spanOf({ type: "instant", id: "start" }),
      law: { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0.25 }] },
      on: [{ type: "frame", frame: onBody("pair"), in: { type: "world" }, ...(turn ? { turn: { x: 0, y: 1, z: 0 } } : { move: { x: 0, y: 1, z: 0 } }) }],
    }],
  });
  const { links } = stated.staging.bodies[0]!.rig;
  const solved = acceptStaged(solvePose(askPose(stated, {
    rounds: 20,
    moved: [{ statement: stated.numbers.get("leads")!, target: 0, at: wanted, velocity: null, shift: !turn, turn, keeps: true }],
    stays: ["leftFoot", "rightFoot"].map((id) => ({ body: 0, link: links.findIndex((one) => one.id === id), interval: { start: 0, end: 1 } })),
  })));
  assert.equal(solved.stopped, "settled");
  assert.ok(solved.answers.length > 0 && solved.answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(solved.answers));
  return solved.pose.bodies[0]!.root;
}

describe("What an addition leaves of a pelvis over held feet", (): void => {
  test("a lowered pelvis does not turn to spare the joints of one leg", (): void => {
    const place = { x: 0, y: 0.95, z: 0 };
    const { position, rotation } = lead({ left: [-25, 20], right: [5, 25] }, { position: place, rotation: Q.identity() }, false);
    assert.ok(V.distance(position, place) <= 1e-6, JSON.stringify(position));
    assert.ok(Q.angle(rotation, Q.identity()) <= 1e-6, JSON.stringify(rotation));
  });

  test("a turned pelvis sinks by what its stretched legs lack and by no more", (): void => {
    const [spread, yaw]: readonly [number, number] = [(12 * Math.PI) / 180, (20 * Math.PI) / 180];
    const { position, rotation } = lead(
      { left: [-12, 0], right: [12, 0] }, { position: { x: 0, y: 1, z: 0 }, rotation: turnBy("y", 20) }, true,
    );
    // Each hip goes 0.125 m aside of the root on a circle, away from its own ankle. The two legs are each other's mirror about the vertical.
    const aside: number = 0.125 * (1 - Math.cos(yaw));
    const ahead: number = LEG * Math.sin(spread) + 0.125 * Math.sin(yaw);
    const drop: number = LEG * Math.cos(spread) - Math.sqrt(LEG * LEG - aside * aside - ahead * ahead);
    assert.ok(V.distance(position, { x: 0, y: 1 - drop, z: 0 }) <= 1e-5, `${JSON.stringify(position)} for a drop of ${drop}`);
    assert.ok(Q.angle(rotation, turnBy("y", 20)) <= 1e-6, JSON.stringify(rotation));
  });
});
