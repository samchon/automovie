import type { IAutoMovieRig, IAutoMovieRigAxis, IAutoMovieStagedCurve, IAutoMovieStagedEvent } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { prepareJumpReasons } from "../least-work/prepareJumpReasons";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { checkSeams } from "./checkSeams";

/** A hand that one joint moves. */
const createArm = (motion: IAutoMovieRigAxis["motion"]): IAutoMovieRig => ({
  type: "rig", id: "arm", links: ["stand", "hand"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [{
    id: "joint", parent: "stand", child: "hand", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "way", motion, direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 }] },
  }],
  sites: [{ id: "grip", material: "skin", surface: { type: "point" }, on: { type: "link", id: "hand", frame: TRIAL_ORIGIN } }],
  materials: [{ id: "skin", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
});

/** A joint that goes on by 1 a second until the middle and stands from then on. */
const STOPS: IAutoMovieStagedCurve = {
  kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2), coefficients: Float64Array.of(-1, 1, 0, 0, 0, 0, 0, 0),
};

/**
 * The first arm holds a box all the time and stops at once at the second at which another arm takes the box.
 *
 * @param speed Metres per second with which the second hand meets the box.
 * @returns What the written motion tells, and whether the check of the solve finds a reason for the first arm.
 */
function takeOver(motion: IAutoMovieRigAxis["motion"], speed: number): { readonly told: readonly string[]; readonly hasReason: boolean } {
  const holding = (id: string, arm: string, from: string) => ({
    type: "relation" as const, id, during: spanOf(atMoment(from), atMoment("last")), a: onBody(arm, "grip"), b: onBody("box"), meet: "frames" as const,
  });
  const { motion: played, numberOf, schedule, staging } = playStated({
    end: 2, instants: { taken: 1 },
    bodies: [
      { id: "first", rig: createArm(motion) },
      { id: "second", rig: createArm(motion) },
      { id: "box", rig: createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }), by: { relation: "holds", body: "first", link: 1 } },
    ],
    statements: [holding("holds", "first", "start"), { ...holding("takes", "second", "taken"), begin: { over: 0, speed } }],
  });
  const whole = { ...played, curves: [...played.curves, STOPS] };
  const bodies = whole.bodies.map((one, body) => (body === 0 ? { ...one, coordinates: Int32Array.of(whole.curves.length - 1) } : one));
  const event = { second: 1, statement: staging.statements[numberOf("takes")]!.address, relation: 1, bodies: Int32Array.of(1, 2), normal: null, point: null, impulse: null, speed: null };
  const events: readonly IAutoMovieStagedEvent[] = [{ ...event, kind: "begin" }, ...(speed > 0 ? [{ ...event, kind: "impact" as const, speed }] : [])];
  const told: string[] = [];
  const { read } = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: { ...whole, bodies } }));
  checkSeams(staging, { ...whole, bodies }, events, read, ({ reason }) => told.push(reason));
  return { told, hasReason: prepareJumpReasons({ staging, schedule })(1).has(0) };
}

describe.each(["slide", "turn"] as const)("A %s that holds a thing which another arm takes", (motion): void => {
  test("has no reason to stop at once", (): void => {
    const { told, hasReason } = takeOver(motion, 0);
    assert.equal(hasReason, false);
    assert.equal(told.length, 1, told.join("\n"));
    assert.match(told[0]!, /The rate of .* of first jumps by 1 at 1 s, where nothing is stated/u);
  });

  test("may stop at once where the other one strikes the thing", (): void => {
    assert.deepEqual(takeOver(motion, 1), { told: [], hasReason: true });
  });
});

test("a recoil stated on a held object cannot change the angle of the arm that gives its axes", () => {
  const { staging, motion, numberOf } = playStated({
    end: 2, instants: { fired: 1 },
    bodies: [
      { id: "arm", rig: createArm("turn"), fixed: true },
      { id: "box", rig: createBlockRig({ id: "box", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
        by: { relation: "holds", body: "arm", frame: "grip", link: 1 } },
    ],
    statements: [
      { type: "relation", id: "holds", during: spanOf(atMoment("start"), atMoment("last")),
        a: onBody("arm", "grip"), b: onBody("box"), meet: "frames" },
      { type: "addition", id: "kick", during: spanOf(atMoment("fired"), atMoment("last")), ramp: 0,
        on: [{ type: "frame", frame: onBody("box"), in: onBody("arm", "grip"), move: { x: 0, y: 0.01, z: 0 } }],
        law: { type: "keys", curve: { keys: [{ at: atMoment("fired"), value: 0 }, { at: atMoment("last"), value: 1 }] } } },
    ],
  });
  const begin: IAutoMovieStagedEvent = {
    second: 1, statement: staging.statements[numberOf("kick")]!.address, relation: -1, kind: "begin",
    bodies: Int32Array.of(1, 0), normal: null, point: null, impulse: null, speed: null,
  };
  const read = (angle: number) => {
    const turn = { ...STOPS, coefficients: Float64Array.of(0, 0, 0, 0, angle, 0, 0, 0) };
    const whole = {
      ...motion, curves: [...motion.curves, turn],
      bodies: motion.bodies.map((one, i) => i === 0 ? { ...one, coordinates: Int32Array.of(motion.curves.length) } : one),
    };
    const told: string[] = [];
    checkSeams(staging, whole, [begin], () => assert.fail("no change of holder"), ({ reason }) => told.push(reason));
    return told;
  };
  assert.deepEqual(read(0), []);
  const jumps = read(12);
  assert.equal(jumps.length, 1);
  assert.match(jumps[0]!, /The value of the coordinate joint\.way of arm jumps by 12 at 1 s, where only begin of kick/u);
});

test.each([true, false])("a force cannot stop a joint, but a blow can pass a fixed arm with a joint: %s", (joint) => {
  const { staging, motion, numberOf } = playStated({
    end: 2, instants: { middle: 1 },
    bodies: [
      { id: "arm", rig: createArm("turn"), fixed: true },
      { id: "bridge", fixed: true, rig: joint ? createArm("slide") : createBlockRig({
        id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [],
      }) },
      { id: "other", rig: createArm("turn") },
    ],
    statements: [
      ...["arm", "other"].map((id) => ({
        type: "relation" as const, id: `holds-${id}`, during: spanOf(atMoment("start"), atMoment("last")),
        a: joint ? onBody("bridge", "grip") : onBody("bridge"), b: onBody(id, "grip"), meet: "frames" as const,
      })),
      { type: "influence", id: "load", when: spanOf(atMoment("middle"), atMoment("last")),
        law: { type: "force", at: onBody("arm", "grip"), in: { type: "world" }, force: { x: 1, y: 0, z: 0 } } },
    ],
  });
  const whole = {
    ...motion, curves: [...motion.curves, STOPS],
    bodies: motion.bodies.map((one, index) =>
      (index === 0 ? { ...one, coordinates: Int32Array.of(motion.curves.length) } : one)),
  };
  const check = (kind: "begin" | "impact") => {
    const told: string[] = [];
    const impact = kind === "impact";
    const event: IAutoMovieStagedEvent = {
      second: 1, statement: staging.statements[numberOf(impact ? "holds-other" : "load")]!.address,
      relation: impact ? 1 : -1, kind, bodies: impact ? Int32Array.of(1, 2) : Int32Array.of(0),
      normal: null, point: null, impulse: null, speed: impact ? 1 : null,
    };
    checkSeams(staging, whole, [event], () => assert.fail("no change of holder"), ({ reason }) => told.push(reason));
    return told;
  };
  const forced = check("begin");
  assert.equal(forced.length, 1);
  assert.match(forced[0]!, /The rate .* of arm jumps by 1 at 1 s/u);
  const impact = check("impact");
  assert.equal(impact.length, joint ? 0 : 1);
  if (!joint) assert.match(impact[0]!, /The rate .* of arm jumps by 1 at 1 s/u);
});
