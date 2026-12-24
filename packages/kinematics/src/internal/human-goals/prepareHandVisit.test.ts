import { vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { prepareReachPoint } from "./prepareReachPoint";
import { prepareTraceSwipe } from "./prepareTraceSwipe";

const none = { x: 0, y: 0, z: 0, w: 1 };
const frame = (x: number, y: number, z: number, rotation = none): Frame => ({ position: { x, y, z }, rotation });
/** An arm that hangs 0.3 + 0.25 m from the shoulder, its index finger straight below the wrist. */
const PLACES: readonly (readonly [AutoMovieHumanoidBone, Vector])[] = [
  ["rightUpperArm", { x: -0.2, y: 1.4, z: 0 }], ["rightLowerArm", { x: -0.2, y: 1.1, z: 0 }],
  ["rightHand", { x: -0.2, y: 0.85, z: 0 }], ["rightIndexProximal", { x: -0.2, y: 0.76, z: 0.02 }],
  ["rightIndexDistal", { x: -0.2, y: 0.71, z: 0.02 }],
];
const bones: IAutoMovieResolvedBone[] = [];
for (const [bone, worldPosition] of PLACES)
  bones[Index[bone]] = { bone, worldPosition, localRotation: none, worldRotation: none };
const owner: Reader.ISubject = {
  id: "a", root: frame(0, 0, 0), bones, motion: null, placement: null, frames: [], clinical: null, polygon: null,
  velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
};
const rig: IRig = {
  skeleton: { id: "s", bones: [] }, parents: new Map(),
  sites: new Map([
    ["indexTipRight", { bone: "rightIndexDistal", frame: frame(0, -0.03, 0) }],
    ["indexPadRight", { bone: "rightIndexDistal", frame: frame(0, -0.02, 0.01, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90)) }],
    ["palmRight", { bone: "rightHand", frame: frame(0, -0.05, 0.02, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90)) }],
  ]),
};
const row: Reader.IAction = {
  performer: "a", action: "act", program: "gesture",
  occurrence: { root: "act", path: [], iterations: [] }, role: null, overlay: null,
  entry: 0, interval: { start: 0, end: 4 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, decisive: 1, events: [],
  instants: [["start", 0], ["ready", 1], ["leave", 2], ["home", 3], ["end", 4]]
    .map(([name, filmSecond]) => ({ name: name as string, filmSecond: filmSecond as number })),
};
const context: IGoalContext = {
  actors: new Set(["a"]), rigs: new Map([["a", rig]]), terminal: 4, driven: new Map(),
  declarations: new Map([["tablet", { id: "tablet", fixed: true, points: {}, frame: frame(0, 1.2, 0.4) }]]),
  base: () => owner,
  props: {
    declarations: [], sites: new Map([["tablet", new Map([["glass", frame(0, 0, 0)]])]]),
    participants: new Map([["tablet", {
      subject: "tablet", frame: frame(0, 1.2, 0.4), points: {},
      affordances: [{ id: "glass", kind: "surface", extent: null, width: 0.2, frame: Transform.identity() }],
    }]]),
  },
};
/** Where the track carries a point that is fixed on the hanging hand. */
function carried(track: IGoalTrack, second: number, point: Vector): Vector {
  const at = track.at({ filmSecond: second }, owner);
  assert.ok(at.success && at.value?.rotation);
  const wrist = Rigid.preparePoint({ position: at.value.point, rotation: at.value.rotation });
  return wrist(V.subtract(point, bones[Index.rightHand]!.worldPosition));
}

test("a pointing finger lies on the line from the shoulder to its target and stops short of a near one", () => {
  const shoulder = bones[Index.rightUpperArm]!.worldPosition;
  const point = (position: Vector, relax?: string) => prepareReachPoint(context, row, {
    side: "right", target: { type: "world", transform: { position, rotation: none } }, times: { point: "ready", relax },
  });
  for (const target of [{ x: 1, y: 2, z: 3 }, { x: -0.2, y: 1.4, z: 0.4 }]) {
    const track = point(target);
    assert.ok(track.success);
    const way = V.normalize(V.subtract(target, shoulder));
    const knuckle = carried(track.value, 2, { x: -0.2, y: 0.76, z: 0.02 });
    const tip = carried(track.value, 2, { x: -0.2, y: 0.68, z: 0.02 });
    for (const place of [knuckle, tip])
      assert.ok(V.length(V.cross(V.subtract(place, shoulder), way)) < 1e-9);
    assert.ok(V.dot(V.subtract(tip, knuckle), way) > 0);
    // The arm is stretched towards a far target, and the tip meets a near one.
    const reach = V.distance(carried(track.value, 2, bones[Index.rightHand]!.worldPosition), shoulder);
    if (V.distance(target, shoulder) > 1) assert.ok(Math.abs(reach - 0.55) < 1e-9);
    else assert.ok(vclose(tip, target, 1e-9) && reach < 0.55);
  }
  const relaxed = point({ x: 1, y: 2, z: 3 }, "home");
  assert.ok(relaxed.success && relaxed.value.end === 3);
  assert.ok(vclose(carried(relaxed.value, 3, { x: -0.2, y: 0.85, z: 0 }), { x: -0.2, y: 0.85, z: 0 }, 1e-9));
  const within = point(shoulder);
  assert.ok(!within.success && within.errors[0]?.kind === "parameter");
});

test("a swipe keeps the index pad on the glass between two shares of the screen's width", () => {
  const swipe = (from: number, to: number, site = "glass") => prepareTraceSwipe(context, row, {
    side: "right", screen: { type: "site", entity: "tablet", site }, from, to,
    at: ["ready", "leave"], travel: ["start", "home"],
  });
  const track = swipe(0.25, -0.25);
  assert.ok(track.success);
  const pad = { x: -0.2, y: 0.69, z: 0.03 };
  assert.ok(vclose(carried(track.value, 1, pad), { x: 0.05, y: 1.2, z: 0.4 }, Film.FILM_REFINEMENT));
  assert.ok(vclose(carried(track.value, 2, pad), { x: -0.05, y: 1.2, z: 0.4 }, Film.FILM_REFINEMENT));
  for (const second of [1.2, 1.5, 1.9]) {
    const place = carried(track.value, second, pad);
    assert.ok(Math.abs(place.y - 1.2) < 1e-9 && Math.abs(place.z - 0.4) < 1e-9 && Math.abs(place.x) < 0.05);
    const at = track.value.at({ filmSecond: second }, owner);
    assert.ok(at.success && at.value?.touch);
  }
  const off = swipe(0.6, 0);
  assert.ok(!off.success && off.errors[0]?.kind === "range");
  const bare = swipe(0, 0.1, "bezel");
  assert.ok(!bare.success && bare.errors[0]?.kind === "affordance");
});
