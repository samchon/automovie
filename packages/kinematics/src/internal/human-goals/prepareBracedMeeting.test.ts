import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanMeeting as Meeting,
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
  const table = { id: pad.prop, frame: origin, fixed: true, points: {} };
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
  const context: IGoalContext = {
    actors: new Set(["a", "b"]), rigs: new Map([["a", rig], ["b", rig]]), base: actor,
    declarations: new Map([[table.id, table]]), driven: new Map(), terminal: 4,
    props: { declarations: [table], sites: new Map([[table.id, new Map([[pad.point, origin]])]]) },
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
            from: { ...elbow, role: "first" }, to: { ...elbow, role: "second" }, degrees: 30 },
        } },
      ],
    }, pending);
  }
  const second = bind("b", "second");
  assert.ok(second.success);
  assert.ok(!bind("b", "second").success);
  const first = bind("a", "first");
  assert.ok(first.success);
  assert.equal(pending.size, 0);
  // Roundoff from the two rotations and the circle intersection.
  const precision: number = 32 * Number.EPSILON;
  for (const filmSecond of [2, 1, 1.5, 2]) {
    const a = first.value.at({ filmSecond }, actor("a"));
    const b = second.value.at({ filmSecond }, actor("b"));
    assert.ok(a.success && a.value && b.success && b.value);
    assert.ok(vclose(a.value.point, b.value.point, precision));
    assert.ok(vclose(a.value.bend, { x: 0, y: 0.05, z: -0.25 }, precision));
    assert.ok(vclose(b.value.bend, { x: 0, y: 0.05, z: 0.25 }, precision));
    assert.ok(nclose(V.distance(a.value.point, a.value.bend), 0.5, precision));
    if (filmSecond === 2) assert.ok(nclose(a.value.point.x, -Math.sqrt(3) / 8, precision));
  }
});
