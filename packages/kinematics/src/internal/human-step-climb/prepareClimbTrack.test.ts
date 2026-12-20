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
  IAutoMovieBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareHumanTracks } from "../human-action/prepareHumanTracks";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { IRig } from "../performance/retainedRigs";
import type { IClimbClock } from "./IClimbClock";
import type { IClimbInput } from "./IClimbInput";
import { prepareClimbClock } from "./prepareClimbClock";
import { prepareClimbTrack } from "./prepareClimbTrack";

type Tracks = NonNullable<ReturnType<typeof prepareHumanTracks>["value"]>;
type Props = IClimbInput["part"]["props"];
type Action = IHumanAction & { climb: IClimbClock };

const entry: Frame = { position: { x: 2, y: 1, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
const steps = { period: 0.5, swing: 0.75, settle: 0.25, clearance: 0.02, edge: 0.01 };
// Metre-scale coordinates and seconds after rigid transforms and cubic evaluation.
const rounding: number = 1e-12;

function flight(change: Partial<Props> = {}): IClimbInput {
  return {
    entry, part: { type: "stepClimb", props: { count: 3, end: "together", steps, ...change } },
    measure: (key) => key === "heel" ? 0.06 : key === "footLength" ? 0.25 : undefined,
  };
}

function place(change: Partial<Props> = {}, cut?: number): Action {
  const input: IClimbInput = flight(change);
  const plan = prepareClimbClock(input);
  if (!plan.success) assert.fail(JSON.stringify(plan.errors));
  const climb = plan.value;
  const row: Reader.IAction = {
    action: "stair", performer: "a", program: "terrain", occurrence: { root: "stair", path: [], iterations: [] },
    role: null, overlay: null, entry: 4, interval: { start: 4, end: cut ?? 4 + climb.seconds },
    entryBase: "standing", exitBase: "standing", defaults: [], variations: [], requested: undefined,
    instants: Object.entries(climb.anchors).map(([name, second]) => ({ name, filmSecond: 4 + second })),
    events: [], decisive: 4 + climb.arrival,
  };
  return { row, climb, parts: [input.part] };
}

function walker(count: () => void = () => {}): IRig {
  function add(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], x: number, y: number, z = 0): void {
    bones.push({ bone, parent, constraint: null, rest: { ...Transform.identity(), translation: { x, y, z } } });
  }
  const bones: IAutoMovieBone[] = [];
  const sites = new Map<string, { bone: IAutoMovieBone["bone"]; frame: Frame }>();
  add("hips", null, 0, 1);
  for (const side of ["left", "right"] as const) {
    add(`${side}UpperLeg`, "hips", side === "left" ? 0.1 : -0.1, 0);
    add(`${side}LowerLeg`, `${side}UpperLeg`, 0, -0.45);
    add(`${side}Foot`, `${side}LowerLeg`, 0, -0.45);
    add(`${side}Toes`, `${side}Foot`, 0, -0.05, 0.13);
    for (const [site, y, z] of [["heel", -0.1, -0.06], ["ball", -0.1, 0.12], ["toe", -0.045, 0.06]] as const)
      sites.set(site + (side === "left" ? "Left" : "Right"), {
        bone: site === "toe" ? `${side}Toes` : `${side}Foot`,
        frame: { position: { x: 0, y, z }, rotation: Q.identity() },
      });
  }
  const skeleton: IAutoMovieSkeleton = { id: "walker", bones };
  const resolve = K.prepareResolvePose(skeleton, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  return { human: true, skeleton, parents: new Map(bones.map((b) => [b.bone, b.parent])), sites,
    resolve(pose) {
      count();
      return K.indexResolvedBones(resolve(pose));
    } };
}

function track(action: Action, rig: IRig = walker()): ISupportTrack {
  const result = prepareClimbTrack(action.climb, rig, action);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

test("the final alternating step closes on the landing before the separate hold", () => {
  const action = place();
  const { climb } = action;
  assert.deepEqual(climb.events.map((p) => p.name), [
    "toeOff1", "treadContact1", "toeOff2", "treadContact2",
    "toeOff3", "treadContact3", "toeOff4", "treadContact4",
  ]);
  assert.ok(nclose(climb.events[0]!.filmSecond, 0.125, rounding));
  assert.ok(nclose(climb.anchors.together!, 2, rounding));
  assert.ok(nclose(climb.anchors.treadContact4!, 2, rounding));
  assert.ok(nclose(climb.seconds, 2.25, rounding));
  const result = track(action);
  assert.deepEqual(result.footfalls.map((f) => f.foot), ["rightFoot", "leftFoot", "rightFoot", "leftFoot"]);
  assert.equal(new Set(result.footfalls.map((f) => f.id)).size, 4);
  for (const time of [6, 6.125, 6.25]) {
    assert.ok(vclose(result.at(time, false).root.position, { x: 2, y: 1.51, z: 2.125 }, rounding));
    const plants = result.contacts.filter((c) => c.start <= time && time <= c.end);
    assert.deepEqual(plants.map((c) => c.part).sort(), ["leftFoot", "rightFoot"]);
    for (const { support } of plants)
      assert.ok(support.kind === "ground" && support.height !== undefined && nclose(support.height, 1.51, rounding));
  }
});

test("step by step lowers the left lead and its partner onto every tread", () => {
  const action = place({ direction: "down", pattern: "stepByStep", lead: "left" });
  const result = track(action);
  assert.ok(nclose(action.climb.arrival, 3, rounding));
  assert.deepEqual(result.footfalls.map((f) => f.foot),
    ["leftFoot", "rightFoot", "leftFoot", "rightFoot", "leftFoot", "rightFoot"]);
  for (const [i, y] of [0.83, 0.83, 0.66, 0.66, 0.49, 0.49].entries())
    assert.ok(nclose(result.footfalls[i]!.point.y, y, rounding));
  assert.ok(vclose(result.at(7, false).root.position, { x: 2, y: 0.49, z: 2.125 }, rounding));
});

test("on a short tread only the downhill end overhangs and the bearing stays on the tread", () => {
  // The first tread runs from 0.24 to 0.46 m. A 0.25 m foot with 0.01 m
  // setback must overhang by 0.04 m. The landing starts at 0.46 m.
  for (const direction of ["up", "down"] as const) {
    const result = track(place({ direction, count: 2, tread: 0.22 }));
    const ankle = result.at(4.5, false).limbs.rightLeg!.point;
    const z = 3 - ankle.z;
    const contact = 3 - result.footfalls[0]!.point.z;
    assert.ok(contact >= 0.24 && contact <= 0.46);
    assert.ok(nclose(z - 0.06, direction === "up" ? 0.2 : 0.25, rounding));
    assert.ok(nclose(z + 0.19, direction === "up" ? 0.45 : 0.5, rounding));
    assert.ok(nclose(3 - result.at(5.5, false).root.position.z, 0.53, rounding));
  }
});

test("an interrupted second swing uses the original clock and retains no future contacts", () => {
  let preparations: number = 0;
  const rig = walker(() => ++preparations);
  const all = track(place(), rig);
  const prefix = track(place({}, 4.875), rig);
  assert.equal(prefix.footfalls.length, 1);
  assert.ok(prefix.knots.every((t) => t <= 4.875));
  assert.ok(prefix.contacts.every((c) => c.start <= c.end && c.end <= 4.875));
  assert.equal(prefix.footSpeed!("rightFoot", 0.1, 4.625, 4.875), 0);
  assert.ok(prefix.footSpeed!("leftToes", 0.1, 4.625, 4.875)! > 0);
  assert.equal(prefix.at(4.625, true).limbs.leftLeg?.planted, true);
  assert.equal(prefix.at(4.625, false).limbs.leftLeg?.planted, false);
  for (const time of [4.875, 4.25, 4.5, 4.8125, 4.875]) {
    const a = all.at(time, false);
    const b = prefix.at(time, false);
    assert.ok(vclose(a.root.position, b.root.position, rounding));
    assert.ok(vclose(a.limbs.leftLeg!.point, b.limbs.leftLeg!.point, rounding));
  }
  assert.ok(vclose(prefix.at(6, true).root.position, all.at(4.875, true).root.position, rounding));
  assert.equal(preparations, 2);
});

test("the constrained descending pelvis reports the derivative of its displayed position", () => {
  const path = track(place({ direction: "down" }));
  // Central differences at metre scale. A microsecond step leaves about
  // 1e-9 m/s subtraction noise plus cubic truncation near the landing.
  const h = 1e-6;
  for (const t of [4.25, 4.48, 4.55, 4.68, 4.98]) {
    const a = path.at(t - h, false).root.position;
    const b = path.at(t + h, false).root.position;
    const velocity = path.at(t, false).velocity;
    assert.ok(velocity);
    assert.ok(vclose(velocity, { x: 0, y: (b.y - a.y) / (2 * h), z: (b.z - a.z) / (2 * h) }, 1e-7));
  }
});

test("invalid flight inputs are reported together and lost settle or placement is refused", () => {
  const invalid = prepareClimbClock(flight({ count: 0, riser: -1, steps: { ...steps, swing: 1, edge: -1 } }));
  assert.ok(!invalid.success);
  assert.deepEqual(invalid.errors.map((e) => e.segments.join(".")),
    ["props.count", "props.riser", "props.steps.swing", "props.steps.edge"]);
  for (const change of [{ steps: undefined }, { on: "escalator" },
    { rail: { point: "bar", hand: "left" } }] as const) {
    const result = prepareClimbClock(flight(change));
    assert.ok(!result.success && result.errors[0]!.kind === "service");
  }
  const lost = prepareClimbClock(flight({ steps: { ...steps, settle: Number.MIN_VALUE } }));
  assert.ok(!lost.success && lost.errors[0]!.kind === "timing");
  // At 2^51 m a 0.51 m landing is distinct but the 0.17 m first rise vanishes.
  const distant = prepareClimbClock({ ...flight(), entry: { ...entry, position: { ...entry.position, y: 2 ** 51 } } });
  assert.ok(!distant.success && distant.errors[0]!.kind === "range" && distant.errors[0]!.value === 1);
  const shifted = place();
  const result = prepareClimbTrack(shifted.climb, walker(), { ...shifted,
    row: { ...shifted.row, instants: [{ name: "together", filmSecond: 5.75 }] } });
  assert.ok(!result.success && result.errors[0]!.kind === "timing");
  const tall = place({ riser: 1 });
  const high = prepareClimbTrack(tall.climb, walker(), tall);
  assert.ok(!high.success && high.errors[0]!.kind === "reach");
});

for (const direction of ["up", "down"] as const)
  test(`the displayed ${direction} swing clears every crossed nosing and keeps the other foot planted`, () => {
    const action = place({ direction });
    const rig = walker();
    const subject: Reader.ISubject = {
      id: "a", root: entry, frames: [], motion: null, placement: null, clinical: null, polygon: null,
      bones: rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [] }),
      velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], surfaces: [], bindings: [], coverage: null,
    };
    const tracks = prepareHumanTracks(subject, rig, [action]);
    if (!tracks.success) assert.fail(JSON.stringify(tracks.errors));
    const crossed = new Set<number>();
    const origin = direction === "up" ? 1.17 : 1;
    const rise = direction === "up" ? 0.17 : -0.17;
    for (let sample = 0; sample < 128; ++sample) {
      const time = 4 + sample / 64;
      const pose: ReturnType<Tracks["at"]> = tracks.value.at(time, false);
      assert.deepEqual(pose.errors, [], String(time));
      if (time < 4.125) continue;
      assert.equal(pose.limbs.length, 2);
      for (const limb of pose.limbs) {
        const planted = tracks.value.contacts.find((c) => c.start <= time && time < c.end &&
          c.part === (limb.limb === "leftLeg" ? "leftFoot" : "rightFoot"));
        assert.equal(limb.contacts.length, 3);
        if (planted?.support.kind === "ground") {
          assert.ok(planted.support.height !== undefined);
          assert.ok(nclose(limb.actual.position.y - 0.1, planted.support.height, Tolerance.FILM_SITE));
          const landing = tracks.value.footfalls.find((p) => p.foot === planted.part && p.filmSecond === planted.start);
          assert.ok(nclose(limb.actual.position.z + 0.06, landing?.point.z ?? 3.06, Tolerance.FILM_SITE));
          continue;
        }
        const ankle = 3 - limb.actual.position.z;
        for (const [i, edge] of [0.24, 0.52, 0.8].entries()) {
          if (ankle - 0.06 > edge || ankle + 0.19 < edge) continue;
          crossed.add(i);
          for (const point of limb.contacts)
            assert.ok(point.actual.y >= origin + i * rise + steps.clearance - Tolerance.FILM_SITE,
              `edge ${i} at ${time}`);
        }
      }
    }
    assert.deepEqual([...crossed], [0, 1, 2]);
  });
