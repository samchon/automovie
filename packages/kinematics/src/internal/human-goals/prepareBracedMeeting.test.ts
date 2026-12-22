import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanMeeting as Meeting,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { prepareBracedMeeting } from "./prepareBracedMeeting";

test("both wrists turn around the same stationary elbow line in either seek order", () => {
  const rotation = Q.identity();
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation };
  const pad = { prop: "desk", point: "top" };
  const table = { id: pad.prop, frame: { position: { ...origin.position }, rotation }, fixed: true, points: {} };
  const meeting: Meeting.IShareArmWrestle = {
    kind: "armWrestle", over: origin.position, surface: pad, elbows: { first: pad, second: pad },
    roles: [
      { name: "first", subject: "a", side: "right" },
      { name: "second", subject: "b", side: "right" },
    ],
  };
  // Upper arm and forearm are each 0.5 m. The shoulders are 1.5 m
  // apart at pad height plus radius, leaving 0.25 m on each side.
  const bones: IAutoMovieResolvedBone[] = [];
  for (const [bone, y] of [["rightUpperArm", 0.05], ["rightLowerArm", -0.45], ["rightHand", -0.95]] as const)
    bones[Index[bone]] = { bone, localRotation: rotation, worldRotation: rotation, worldPosition: { x: 0, y, z: 0 } };
  const rig: IRig = {
    skeleton: { id: "pair", bones: [] }, resolve: () => bones, parents: new Map(),
    sites: new Map([["palmRight", { bone: "rightHand", frame: origin }]]),
    measures: new Map([["forearmRadius", 0.05]]),
  };
  function actor(id: string): Reader.ISubject {
    return { id, root: { position: { x: 0, y: 0, z: id === "a" ? -0.75 : 0.75 }, rotation },
      bones, motion: null, placement: null, frames: [], clinical: null, polygon: null,
      velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
  }
  const surface = {
    id: pad.point, kind: "surface" as const, width: 1, depth: 0.6, extent: null,
    frame: { translation: origin.position, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
  const context: IGoalContext = {
    actors: new Set(["a", "b"]), rigs: new Map([["a", rig], ["b", rig]]), base: actor,
    declarations: new Map([[table.id, table]]), driven: new Map(), terminal: 4,
    props: {
      declarations: [table], sites: new Map([[table.id, new Map([[pad.point, origin]])]]),
      participants: new Map([[table.id, { ...table, subject: table.id, affordances: [surface] }]]),
    },
  };
  const pending = new Map<string, Map<string, IGoalTrack>>();
  function bind(performer: string, role: string, degrees = 30) {
    const row: Reader.IAction = {
      performer, action: "hold", program: "hold", occurrence: { root: "hold", path: [], iterations: [] },
      role, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: "seated", exitBase: "seated",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: ["start", "set", "turn", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
    };
    const palm = { type: "meeting", meeting, role } as const;
    const elbow = { ...palm, contact: "elbow" } as const;
    const hand = { type: "hand", side: "right", surface: "palm" } as const;
    return prepareBracedMeeting(context, row, {
      side: "right", back: "end",
      brace: { start: "set", end: "release", goal: {
        effector: { type: "elbow", side: "right" }, target: elbow, align: "frame",
      } },
      stages: [
        { type: "goal", start: "set", touch: true, goal: { effector: hand, target: palm, align: "frame" } },
        { type: "goal", start: "turn", end: "release", touch: true, goal: {
          effector: hand, align: "frame", target: { type: "turn", of: palm,
            from: { ...elbow, role: "first" }, to: { ...elbow, role: "second" }, degrees },
        } },
      ],
    }, pending);
  }
  // Only one elbow loses its radius margin on each translated face.
  // The opposite arm must reject the pair even if it binds first.
  for (const shift of [-0.01, 0.01]) {
    table.frame.position.z = shift;
    assert.ok(!bind(shift > 0 ? "b" : "a", shift > 0 ? "second" : "first").success);
    assert.equal(pending.size, 0);
  }
  table.frame.position.z = 0;
  surface.width = 0;
  assert.ok(!bind("a", "first").success);
  // Both elbows and the initial wrists fit. The turn carries the
  // wrist centre to x = -sqrt(3)/8, leaving less than a radius.
  surface.width = 0.5;
  assert.ok(!bind("b", "second").success);
  // A smaller sweep fits the same face in the opposite direction.
  assert.ok(bind("a", "first", -15).success);
  assert.ok(bind("b", "second", -15).success);
  surface.width = 1;
  const second = bind("b", "second");
  assert.ok(second.success);
  assert.ok(!bind("b", "second").success);
  const first = bind("a", "first");
  assert.ok(first.success);
  assert.equal(pending.size, 0);
  // Roundoff from the two rotations and the circle intersection.
  const precision: number = 32 * Number.EPSILON;
  for (const filmSecond of [2, 1, 1.5, 2]) {
    const a = first.value.arm.at({ filmSecond }, actor("a"));
    const b = second.value.arm.at({ filmSecond }, actor("b"));
    assert.ok(a.success && a.value && b.success && b.value);
    assert.ok(vclose(a.value.point, b.value.point, precision));
    assert.ok(vclose(a.value.bend, { x: 0, y: 0.05, z: -0.25 }, precision));
    assert.ok(vclose(b.value.bend, { x: 0, y: 0.05, z: 0.25 }, precision));
    assert.ok(nclose(V.distance(a.value.point, a.value.bend), 0.5, precision));
    const pairs: [IGoalTrack, IAutoMovieHumanLimbGoal][] = [[first.value.arm, a.value], [second.value.arm, b.value]];
    for (const [track, goal] of pairs) {
      const played = bones.slice();
      const elbow = Index.rightLowerArm;
      const wrist = Index.rightHand;
      played[elbow] = { ...bones[elbow]!, worldPosition: goal.bend };
      played[wrist] = { ...bones[wrist]!, worldPosition: goal.point };
      const subject = { ...actor(track.performer), root: origin, bones: played };
      assert.ok(track.checkFit);
      assert.equal(track.checkFit({ filmSecond }, subject), undefined);
      played[wrist] = { ...played[wrist]!, worldPosition: { ...goal.point, y: 0.01 } };
      assert.ok(track.checkFit({ filmSecond }, subject)?.length);
      played[wrist] = { ...played[wrist]!, worldPosition: goal.point };
      played[elbow] = { ...played[elbow]!, worldPosition: { ...goal.bend, z: 0.29 } };
      assert.ok(track.checkFit({ filmSecond }, subject)?.length);
      assert.equal(track.checkFit({ filmSecond: 0 }, subject), undefined);
    }
    if (filmSecond === 2) assert.ok(nclose(a.value.point.x, -Math.sqrt(3) / 8, precision));
  }
});

test("coupled seated lean finds a common lift when independent least leans do not intersect", () => {
  const rotation = Q.identity();
  const origin = { position: { x: 0, y: 0, z: 0 }, rotation };
  const pad = { prop: "desk", point: "top" };
  const table = { id: pad.prop, frame: { position: { ...origin.position }, rotation }, fixed: true, points: {} };
  const meeting: Meeting.IShareArmWrestle = {
    kind: "armWrestle", over: origin.position, surface: pad, elbows: { first: pad, second: pad },
    roles: [
      { name: "first", subject: "a", side: "right" },
      { name: "second", subject: "b", side: "right" },
    ],
  };
  // Participant "a" leans forward via spine flexion: at share = 0 its shoulder
  // is at z = -0.90 (d = 0.90, r = 0.50 => highA = 0.35 m), which admits "a"
  // alone (|d - r| = 0.40 <= run) but misses participant "b"'s lift floor.
  // Participant "b" has upper = 0.20, lower = 0.50 at z = 0.10 (d + r = 0.30
  // => lowB = sqrt(0.5^2 - 0.3^2) + 0.05 = 0.45 m > 0.35 m).
  // Independent least-lean picks share = 0 for "a" and fails; the coupled LM
  // increases "a"'s spine flexion so highA rises above 0.45 m.
  function makeRig(canLean: boolean): IRig {
    const bonesAt = (spineFlex: number): IAutoMovieResolvedBone[] => {
      const forwardShift: number = canLean ? 0.2 * (spineFlex / 40) : 0;
      const upperLen: number = canLean ? 0.5 : 0.2;
      const list: IAutoMovieResolvedBone[] = [];
      for (const [bone, y] of [
        ["rightUpperArm", 0.05],
        ["rightLowerArm", 0.05 - upperLen],
        ["rightHand", 0.05 - upperLen - 0.5],
      ] as const)
        list[Index[bone]] = {
          bone,
          localRotation: rotation,
          worldRotation: rotation,
          worldPosition: { x: 0, y, z: forwardShift },
        };
      return list;
    };
    return {
      skeleton: {
        id: canLean ? "leaner" : "fixed",
        bones: canLean
          ? [{
              bone: "spine",
              parent: null,
              rest: { translation: origin.position, rotation, scale: { x: 1, y: 1, z: 1 } },
              constraint: { flexion: { min: 0, max: 40 }, abduction: null, twist: null },
            }]
          : [],
      },
      resolve: (pose) => bonesAt(pose.joints.find((j) => j.bone === "spine")?.flexion ?? 0),
      parents: new Map(),
      sites: new Map([["palmRight", { bone: "rightHand", frame: origin }]]),
      measures: new Map([["forearmRadius", 0.05]]),
    };
  }
  const rigA = makeRig(true);
  const rigB = makeRig(false);
  const bonesA0 = rigA.resolve!({ skeleton: "leaner", root: null, joints: [] });
  const bonesB0 = rigB.resolve!({ skeleton: "fixed", root: null, joints: [] });
  function actor(id: string): Reader.ISubject {
    return {
      id,
      root: { position: { x: 0, y: 0, z: id === "a" ? -0.9 : 0.1 }, rotation },
      bones: id === "a" ? bonesA0 : bonesB0,
      motion: null, placement: null, frames: [], clinical: null, polygon: null,
      velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
    };
  }
  const surface = {
    id: pad.point, kind: "surface" as const, width: 1.4, depth: 1.4, extent: null,
    frame: { translation: origin.position, rotation, scale: { x: 1, y: 1, z: 1 } },
  };
  const context: IGoalContext = {
    actors: new Set(["a", "b"]), rigs: new Map([["a", rigA], ["b", rigB]]), base: actor,
    declarations: new Map([[table.id, table]]), driven: new Map(), terminal: 4,
    props: {
      declarations: [table], sites: new Map([[table.id, new Map([[pad.point, origin]])]]),
      participants: new Map([[table.id, { ...table, subject: table.id, affordances: [surface] }]]),
    },
  };
  const pending = new Map<string, Map<string, IGoalTrack>>();
  function bind(performer: string, role: string) {
    const row: Reader.IAction = {
      performer, action: "hold", program: "hold", occurrence: { root: "hold", path: [], iterations: [] },
      role, overlay: null, entry: 0, interval: { start: 0, end: 4 }, entryBase: "seated", exitBase: "seated",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: ["start", "set", "turn", "release", "end"].map((name, filmSecond) => ({ name, filmSecond })),
    };
    const palm = { type: "meeting", meeting, role } as const;
    const elbow = { ...palm, contact: "elbow" } as const;
    const hand = { type: "hand", side: "right", surface: "palm" } as const;
    return prepareBracedMeeting(context, row, {
      side: "right", back: "end",
      brace: { start: "set", end: "release", goal: {
        effector: { type: "elbow", side: "right" }, target: elbow, align: "frame",
      } },
      stages: [
        { type: "goal", start: "set", touch: true, goal: { effector: hand, target: palm, align: "frame" } },
        { type: "goal", start: "turn", end: "release", touch: true, goal: {
          effector: hand, align: "frame", target: { type: "turn", of: palm,
            from: { ...elbow, role: "first" }, to: { ...elbow, role: "second" }, degrees: 20 },
        } },
      ],
    }, pending);
  }
  const first = bind("a", "first");
  assert.ok(first.success, first.success ? undefined : JSON.stringify(first.errors));
  const second = bind("b", "second");
  assert.ok(second.success);
  const sampleA = first.value.arm.at({ filmSecond: 1 }, actor("a"));
  assert.ok(sampleA.success && sampleA.value?.fitted);
  const spineFlex = sampleA.value.fitted.pose.joints.find((j) => j.bone === "spine")?.flexion ?? 0;
  assert.ok(spineFlex > 0);
});
