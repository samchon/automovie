import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigidTransform, IAutoMovieStagingValue } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { supportRig } from "../test/support/supportRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { beginPose } from "./beginPose";
import { readState } from "./readState";
import { solvePose } from "./solvePose";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";
import { warmPose } from "./warmPose";

/** Metres from a hip to its ankle at full stretch. */
const LEG: number = 0.875;

/** Degrees of a hip and a knee by their sides. */
type Legs = Readonly<Record<"left" | "right", readonly [hip: number, knee: number]>>;

/** Ask the pelvis of a body whose feet stay for a place or an attitude. */
function ask(legs: Legs, wanted: IAutoMovieRigidTransform, turn: boolean, rig: IAutoMovieRig = supportRig()): AutoMovieKinematicsPoseSolve.IProps {
  const stated = stateBodies({
    bodies: [{
      rig, place: { position: { x: 0, y: 1, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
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
  return askPose(stated, {
    rounds: 20,
    moved: [{ statement: stated.numbers.get("leads")!, target: 0, at: wanted, velocity: null, shift: !turn, turn, keeps: true }],
    stays: ["leftFoot", "rightFoot"].map((id) => ({ body: 0, link: links.findIndex((one) => one.id === id), interval: { start: 0, end: 1 } })),
  });
}

/** Lead the pelvis of a body whose feet stay, and tell its root. */
function lead(legs: Legs, wanted: IAutoMovieRigidTransform, turn: boolean, rig?: IAutoMovieRig): IAutoMovieRigidTransform {
  const solved = acceptStaged(solvePose(ask(legs, wanted, turn, rig)));
  assert.equal(solved.stopped, "settled");
  assert.ok(solved.answers.length > 0 && solved.answers.every(({ outcome }) => outcome.type === "met"), JSON.stringify(solved.answers));
  return solved.pose.bodies[0]!.root;
}

describe("What an addition leaves of a pelvis over held feet", (): void => {
  test("a lowered pelvis does not turn to spare the joints of one leg", (): void => {
    const place = { x: 0, y: 0.95, z: 0 };
    const { position, rotation } = lead({ left: [-25, 20], right: [5, 25] }, { position: place, rotation: AutoMovieGeometryQuaternion.identity() }, false);
    assert.ok(AutoMovieGeometryVector3.distance(position, place) <= 1e-6, JSON.stringify(position));
    assert.ok(AutoMovieGeometryQuaternion.angle(rotation, AutoMovieGeometryQuaternion.identity()) <= 1e-6, JSON.stringify(rotation));
  });

  test("straight legs fold below a lowered pelvis before the search begins", (): void => {
    const place = { x: 0, y: 0.95, z: 0 };
    const [legs, wanted] = [{ left: [-12, 0], right: [12, 0] }, { position: place, rotation: AutoMovieGeometryQuaternion.identity() }] as const;
    // Knees that bend to one side alone leave a straight leg no other posture.
    const plain = supportRig();
    const rig: IAutoMovieRig = {
      ...plain,
      joints: plain.joints!.map((one) => (one.id.endsWith("Shank") && one.motion.type === "axes"
        ? { ...one, motion: { ...one.motion, axes: one.motion.axes.map((axis) => ({ ...axis, range: { least: 0, most: 150 } })) } }
        : one)),
      ends: ["left", "right"].map((side) => ({
        id: side, from: "pelvis", site: side + "Sole",
        rest: { position: { x: side === "left" ? 0.125 : -0.125, y: -1, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
        bend: { type: "toward", joint: side + "Shank", direction: { x: 0, y: 0, z: 1 } },
      })),
    };
    const problem = stateProblem(ask(legs, wanted, false, rig));
    const begun = beginPose(problem);
    const folded = warmPose(problem, begun);
    assert.ok(folded !== null);
    assert.ok(AutoMovieGeometryVector3.distance(folded.bodies[0]!.root.position, place) <= 1e-9, JSON.stringify(folded.bodies[0]!.root));
    assert.ok(AutoMovieGeometryQuaternion.angle(folded.bodies[0]!.root.rotation, AutoMovieGeometryQuaternion.identity()) <= 1e-9, JSON.stringify(folded.bodies[0]!.root));
    // Both legs lack the same height, so their knees fold alike and leave the feet where they stay.
    const state = readState(problem, folded);
    assert.ok(state.misses.every(({ most }) => most <= 0.1), state.misses.map(({ most }) => most).join(" "));
    const { position, rotation } = lead(legs, wanted, false, rig);
    assert.ok(AutoMovieGeometryVector3.distance(position, place) <= 1e-6, JSON.stringify(position));
    assert.ok(AutoMovieGeometryQuaternion.angle(rotation, AutoMovieGeometryQuaternion.identity()) <= 1e-6, JSON.stringify(rotation));
  });

  test("a turned pelvis sinks by what its stretched legs lack and by no more", (): void => {
    const [spread, yaw]: readonly [number, number] = [(12 * Math.PI) / 180, (20 * Math.PI) / 180];
    const { position, rotation } = lead(
      { left: [-12, 0], right: [12, 0] }, { position: { x: 0, y: 1, z: 0 }, rotation: turnBy("y", 20) }, true,
    );
    // Each hip goes 0.125 m aside of the root on a circle, away from its own ankle. The two legs are each other's mirror about the vertical.
    const aside: number = 0.125 * (1 - AutoMovieGeometryMath.cos(yaw));
    const ahead: number = LEG * AutoMovieGeometryMath.sin(spread) + 0.125 * AutoMovieGeometryMath.sin(yaw);
    const drop: number = LEG * AutoMovieGeometryMath.cos(spread) - Math.sqrt(LEG * LEG - aside * aside - ahead * ahead);
    assert.ok(AutoMovieGeometryVector3.distance(position, { x: 0, y: 1 - drop, z: 0 }) <= 1e-5, `${JSON.stringify(position)} for a drop of ${drop}`);
    assert.ok(AutoMovieGeometryQuaternion.angle(rotation, turnBy("y", 20)) <= 1e-6, JSON.stringify(rotation));
  });

  test("a leg with little slack shows after the first step that the turned pelvis has to give way", (): void => {
    const [legs, wanted] = [{ left: [-25, 35], right: [2.35, 4.5] }, { position: { x: 0, y: 1, z: 0 }, rotation: turnBy("y", 20) }] as const;
    const problem = stateProblem(ask(legs, wanted, true));
    const { state, contradicts, rounds } = tryDirect(problem, readState(problem, beginPose(problem)), 20);
    assert.deepEqual([state, contradicts, rounds], [null, true, 1]);

    const { position, rotation } = lead(legs, wanted, true);
    // The pelvis goes to the nearest place from which the right leg still reaches its ankle.
    const [hip, knee] = [2.35, 6.85].map((angle) => (angle * Math.PI) / 180) as [number, number];
    const leg = {
      x: 0,
      y: -0.375 * AutoMovieGeometryMath.cos(hip) - 0.5 * AutoMovieGeometryMath.cos(knee),
      z: -0.375 * AutoMovieGeometryMath.sin(hip) - 0.5 * AutoMovieGeometryMath.sin(knee),
    };
    const side = { x: -0.125, y: 0, z: 0 };
    const centre = AutoMovieGeometryVector3.add(wanted.position, AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.add(side, leg), AutoMovieGeometryQuaternion.rotateVector(wanted.rotation, side)));
    const nearest = AutoMovieGeometryVector3.addScaled(centre, AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(wanted.position, centre)), LEG);
    assert.ok(AutoMovieGeometryVector3.distance(wanted.position, centre) > LEG + 1e-3);
    assert.ok(AutoMovieGeometryVector3.distance(position, nearest) <= 1e-5, `${JSON.stringify(position)} for ${JSON.stringify(nearest)}`);
    assert.ok(AutoMovieGeometryQuaternion.angle(rotation, wanted.rotation) <= 1e-6, JSON.stringify(rotation));
  });
});
