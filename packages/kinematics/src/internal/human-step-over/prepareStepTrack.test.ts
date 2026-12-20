import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanSide,
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareRootTracks } from "../performance/prepareRootTracks";
import type { IRig } from "../performance/retainedRigs";
import type { IStepClock } from "./IStepClock";
import type { IStepInput } from "./IStepInput";
import { observeStepOver } from "./observeStepOver";
import { prepareStepClock } from "./prepareStepClock";
import { prepareStepTrack } from "./prepareStepTrack";

const entry: Frame = { position: { x: 2, y: 1, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
const edge: Frame = { position: { x: 2, y: 1.1, z: 2.72 }, rotation: Q.identity() };
const top: Frame = { ...edge, position: { ...edge.position, z: 2.6575 } };
const timing = { prepare: 0.25, leadSwing: 0.625, transfer: 0.125, trailSwing: 0.75, settle: 0.25 };
const times = { leadToeOff: "up", leadContact: "across", trailToeOff: "follow", trailContact: "down" };
const input: IStepInput = {
  entry, edge, top,
  measure: { hipHeight: 1, heel: 0.06, footLength: 0.25, thigh: 0.45, shank: 0.45 },
  part: { type: "stepOver", props: { obstacle: "kerb", times, advance: 0.625, timing } },
};
const rate = { numerator: 120, denominator: 1 };
// Rounding in metre-scale translations and cubic interpolation.
const rounding: number = 1e-12;

function body(onResolve: () => void): IRig {
  function bone(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"],
    x: number, y: number, z = 0): IAutoMovieBone {
    return { bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z } } };
  }
  const links: IAutoMovieBone[] = [bone("hips", null, 0, 1)];
  const sites = new Map<string, { bone: IAutoMovieBone["bone"]; frame: Frame }>();
  for (const side of ["left", "right"] as const) {
    const suffix = side === "left" ? "Left" : "Right";
    links.push(bone(`${side}UpperLeg`, "hips", side === "left" ? 0.1 : -0.1, 0),
      bone(`${side}LowerLeg`, `${side}UpperLeg`, 0, -0.45),
      bone(`${side}Foot`, `${side}LowerLeg`, 0, -0.45),
      bone(`${side}Toes`, `${side}Foot`, 0, -0.05, 0.13));
    for (const [site, y, z] of [["heel", -0.1, -0.06], ["ball", -0.1, 0.12], ["toe", -0.045, 0.06]] as const)
      sites.set(site + suffix, { bone: site === "toe" ? `${side}Toes` : `${side}Foot`,
        frame: { position: { x: 0, y, z }, rotation: Q.identity() } });
  }
  const skeleton: IAutoMovieSkeleton = { id: "walker", bones: links };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return { skeleton, sites, human: true, parents: new Map(links.map((link) => [link.bone, link.parent])),
    resolve(pose) {
      onResolve();
      return K.indexResolvedBones(resolve(pose));
    } };
}

function crossing(lead: AutoMovieHumanSide, end = 6): IHumanAction & { step: IStepClock } {
  const part: IStepInput["part"] = { ...input.part, props: { ...input.part.props, lead } };
  const plan = prepareStepClock({ ...input, part });
  if (!plan.success) assert.fail(JSON.stringify(plan.errors));
  const row: Reader.IAction = {
    action: "cross", performer: "a", program: "walk", occurrence: { root: "cross", path: [], iterations: [] },
    role: null, overlay: null, entry: 4, interval: { start: 4, end },
    entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
    instants: Object.entries(plan.value.anchors!).map(([name, second]) => ({ name, filmSecond: 4 + second })),
    events: [], decisive: 5.75,
  };
  return { row, step: plan.value, parts: [part] };
}

test("the crossing retains custom anchors and refuses absent timing only when measured", () => {
  const plan = prepareStepClock(input);
  assert.ok(plan.success && plan.value.anchors);
  assert.equal(plan.value.lead, "right");
  assert.ok(nclose(plan.value.seconds!, 2, rounding));
  assert.ok(nclose(plan.value.anchors.follow!, 1, rounding));
  assert.ok(nclose(plan.value.anchors.down!, 1.75, rounding));
  assert.ok(vclose(plan.value.exit.position, { x: 2, y: 1, z: 2.375 }, rounding));
  const bound: IStepInput = { ...input, part: { type: "stepOver", props: { ...input.part.props, timing: undefined } } };
  assert.ok(prepareStepClock({ ...bound, needsTiming: false }).success);
  const missing = prepareStepClock(bound);
  assert.ok(!missing.success && missing.errors[0]!.kind === "service");
  const distant = prepareStepClock({ ...input,
    edge: { ...edge, position: { ...edge.position, z: 1.325 } },
    top: { ...top, position: { ...top.position, z: 1.2625 } } });
  assert.ok(!distant.success && distant.errors[0]!.kind === "reach");
  const lost = prepareStepClock({ ...input, part: { type: "stepOver", props: { ...input.part.props,
    timing: { ...timing, transfer: Number.MIN_VALUE } } } });
  assert.ok(!lost.success && lost.errors[0]!.kind === "timing");
});

test("a cut preserves the placed stride and never moves the second landing earlier", () => {
  let reads = 0;
  const rig = body(() => ++reads);
  function track(end: number) {
    const action = crossing("right", end);
    const result = prepareStepTrack(action.step, rig, action);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value;
  }
  const whole = track(6);
  const prefix = track(5.375);
  const landed = track(5.75);
  assert.equal(prefix.footfalls.length, 1);
  assert.ok(prefix.contacts.every((c) => c.end <= 5.375));
  assert.ok(prefix.knots.every((t) => t <= 5.375));
  assert.equal(landed.footfalls.length, 2);
  assert.ok(landed.contacts.some((c) => c.part === "leftFoot" && c.start === 5.75 && c.end === 5.75));
  assert.equal(whole.footSpeed!("leftFoot", 0.1, 4.25, 4.875), 0);
  assert.ok(whole.footSpeed!("rightToes", 0.1, 4.25, 4.875)! > 0);
  for (const time of [5.375, 4.5625, 5, 4.875, 5.375]) {
    const a = whole.at(time, true);
    const b = prefix.at(time, true);
    assert.ok(vclose(a.root.position, b.root.position, rounding));
    assert.ok(vclose(a.limbs.leftLeg!.point, b.limbs.leftLeg!.point, rounding));
  }
  const cut = prefix.at(6, false);
  assert.ok(cut.limbs.leftLeg!.point.y > 1.2);
  assert.ok(vclose(cut.root.position, whole.at(5.375, true).root.position, rounding));
  assert.ok(vclose(landed.at(5.75, true).root.position, { x: 2, y: 1, z: 2.375 }, rounding));
  assert.equal(reads, 3);
});

test("a displayed toe violation survives reduction and tied minima keep their first instant", () => {
  const { row, step } = crossing("left");
  const samples: number[] = [];
  const reader = preparePerformanceReader({
    actions: [row], events: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, row.interval, ({ filmSecond }) => {
    samples.push(filmSecond);
    const leading = filmSecond < 5;
    const suffix = leading ? "Left" : "Right";
    const landed = filmSecond === (leading ? 4.875 : 5.75);
    const frames: Reader.IFrame[] = ["heel", "ball", "toe"].map((site): Reader.IFrame => ({
      type: "site", performer: "a", path: [site + suffix],
      world: { ...Transform.identity(), translation: {
        x: 2, y: landed ? 1 : site === "toe" ? 1.05 : 1.25, z: landed ? 2.5 : 2.65,
      } },
    }));
    const actor: Reader.ISubject = {
      id: "a", root: entry, frames, motion: null, placement: null, clinical: null, polygon: null,
      bones: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [],
      surfaces: [], bindings: [], coverage: null,
    };
    return { success: true, value: { filmSecond, performers: [actor], shapes: [], flights: [],
      inHand: [], effects: [], groupContacts: [] } };
  });
  const result = observeStepOver(reader, "a", row, step, { numerator: 4, denominator: 1 });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.equal(samples.length, 8);
  assert.ok(nclose(samples[1]!, 4.25 + 0.625 / 3, rounding));
  assert.ok(nclose(result.value.lead.toe.clearance!.value, -0.05, rounding));
  assert.ok(nclose(result.value.lead.toe.clearance!.filmSecond, 4.25, rounding));
  assert.ok(nclose(result.value.trail.heel.clearance!.filmSecond, 5, rounding));
  assert.ok(nclose(result.value.trail.ball.beyond, 0.095, rounding));
});

for (const lead of ["left", "right"] as const)
  test(`the fitted ${lead} lead and trailing sole clear the kerb and finish grounded`, () => {
    const rig = body(() => {});
    const action = crossing(lead);
    const { row, step } = action;
    const subject: Reader.ISubject = {
      id: "a", root: entry, frames: [], motion: null, placement: null, clinical: null, polygon: null,
      bones: rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [] }),
      velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], surfaces: [], bindings: [], coverage: null,
    };
    const tracks = prepareHumanTracks(subject, rig, [action]);
    if (!tracks.success) assert.fail(JSON.stringify(tracks.errors));
    const { contacts } = tracks.value;
    for (const [time, foot] of [[4.5, lead === "left" ? "rightFoot" : "leftFoot"], [5.5, `${lead}Foot`]] as const)
      assert.deepEqual(contacts.filter((c) => c.start < time && c.end > time).map((c) => c.part), [foot]);
    const motion = prepareRootTracks(subject, [], [], row.interval, [], rig, tracks.value);
    let samples = 0;
    const reader = preparePerformanceReader({
      actions: [row], events: [], cues: [], custody: [], contacts, interactions: [], simulations: [],
    }, row.interval, (instant) => {
      ++samples;
      const pose = motion.sample(instant);
      if (pose.errors?.length) return { success: false, value: null, errors: pose.errors };
      return { success: true, value: { filmSecond: instant.filmSecond, performers: [pose.subject],
        shapes: [], flights: [], inHand: [], effects: [], groupContacts: [] } };
    }, undefined, undefined, undefined, new Map([["a", rig]]));
    const clipped = observeStepOver(reader, "a", crossing(lead, 5.5).row, step, rate);
    assert.ok(!clipped.success);
    assert.equal(samples, 0);
    const measured = observeStepOver(reader, "a", row, step, rate);
    if (!measured.success) assert.fail(JSON.stringify(measured.errors));
    assert.equal(samples, 76 + 91);
    for (const swing of [measured.value.lead, measured.value.trail]) {
      assert.ok(nclose(swing.landingHeight, 0, Tolerance.FILM_SITE));
      for (const point of [swing.heel, swing.ball, swing.toe]) {
        assert.ok(point.clearance && point.clearance.value >= 0.1 - Tolerance.FILM_SITE);
        assert.ok(point.beyond > 0);
      }
    }
  });
