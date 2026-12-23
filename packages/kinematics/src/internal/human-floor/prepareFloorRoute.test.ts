import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { prepareSupportBalanceModel } from "../human-support/prepareSupportBalanceModel";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { floorFigure } from "../test/human-floor/floorFigure";
import { prepareFloorLowest } from "./prepareFloorLowest";
import { prepareFloorRoute } from "./prepareFloorRoute";

type LieDown = Extract<IHumanAction.Part, { type: "lieDown" }>;
type Route = LieDown["props"]["route"];

const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const TURNED: IAutoMovieRigidTransform = { position: { x: 2, y: 0.5, z: -3 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(37) };

/** An average figure, a small one and one with long legs. */
const FIGURES: readonly (() => IRig)[] = [() => floorFigure(), () => floorFigure({ size: 0.6 }), () => floorFigure({ legs: 1.2 })];

/** The arms hang at the sides of a body that starts on its feet. */
const HANGING: readonly IAutoMovieJointPose[] = (["leftUpperArm", "rightUpperArm"] as const)
  .map((bone) => ({ bone, flexion: 0, abduction: 0, twist: 0 }));
const TIMES = { start: 0, knees: 1, seat: 2, back: 3 };
const SUPINE: Route = [
  { posture: "kneel", time: "knees", lead: "right" },
  { posture: "sitSide", time: "seat", legs: "left", touches: ["palmRight", "hipRight"] },
  { posture: "supine", time: "back" },
];

function run(rig: IRig, placement: IAutoMovieRigidTransform, route: Route,
  times: Readonly<Record<string, number>> = TIMES, entryBase: Reader.IAction["entryBase"] = "standing"): ReturnType<typeof prepareFloorRoute> {
  const part: LieDown = { type: "lieDown", props: { start: "start", route } };
  const action: IHumanAction = { parts: [part], row: {
    action: "floor", performer: "a", program: "floor", occurrence: { root: "floor", path: [], iterations: [] }, role: null, overlay: null,
    entry: 0, interval: { start: 0, end: 4 }, entryBase, exitBase: "lying", defaults: [], variations: [], requested: undefined, events: [],
    decisive: null, instants: Object.entries(times).map(([name, filmSecond]) => ({ name, filmSecond })),
  } };
  return prepareFloorRoute(action, part, rig, placement, HANGING, []);
}
function lie(rig: IRig, placement: IAutoMovieRigidTransform, route: Route = SUPINE): ISupportTrack {
  const result = run(rig, placement, route);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}
function near(a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number, message: string): void {
  assert.ok(V.distance(a, b) <= tolerance, message + ": " + V.distance(a, b));
}
/** World place of the pelvis. */
function pelvis(rig: IRig, { root, joints }: ITravelPose): IAutoMovieVector3 {
  const hips = rigSite(rig, rig.resolve!({ skeleton: "figure", root: null, joints: [...joints] }), "hips")!;
  return V.add(root.position, Q.rotateVector(root.rotation, hips.position));
}

test("a body goes from its feet to its back over a knee and a palm, with a support at every instant", () => {
  for (const figure of FIGURES) {
    const rig: IRig = figure();
    const { at, contacts } = lie(rig, ORIGIN);
    for (let second: number = 0; second <= 4; second += 0.05)
      assert.ok(contacts.some(({ start, end }): boolean => start <= second && second <= end), "no support at " + second);
    const palm: Reader.IContact = contacts.find(({ part }): boolean => part === "rightHand")!;
    const seat: Reader.IContact = contacts.find(({ part }): boolean => part === "seat")!;
    assert.ok(palm.start < seat.start && seat.start <= palm.end);
    // The right knee leads and the left one lands with the stage.
    assert.deepEqual(["rightLowerLeg", "leftLowerLeg"].map((name): number => contacts.find(({ part }): boolean => part === name)!.start), [0.5, 1]);
    // The pelvis moves without a step between two stages.
    for (const second of [1, 2, 3]) near(pelvis(rig, at(second, true)), pelvis(rig, at(second, false)), 1e-9, "step at " + second);
    // A palm that bears keeps its place.
    const goal: IAutoMovieVector3 = at(palm.start, false).limbs.rightArm!.point;
    near(at((palm.start + 2) / 2, false).limbs.rightArm!.point, goal, 0, "palm");
    // Flat on the back, the pelvis looks up from a radius over the floor.
    const last: ITravelPose = at(4, true);
    assert.ok(Math.abs(Q.rotateVector(last.root.rotation, { x: 0, y: 0, z: 1 }).y - 1) < 1e-12);
    assert.ok(Math.abs(pelvis(rig, last).y - 0.12 * rig.stature! / 1.8) < 1e-9);
  }
});

test("a turned and moved entry turns and moves the whole way with it", () => {
  const rig: IRig = floorFigure();
  const plain: ISupportTrack = lie(rig, ORIGIN), turned: ISupportTrack = lie(rig, TURNED);
  for (const second of [0, 0.7, 1.4, 1.8, 2.5, 3, 4]) {
    const a: ITravelPose = plain.at(second, false), b: ITravelPose = turned.at(second, false);
    near(b.root.position, V.add(TURNED.position, Q.rotateVector(TURNED.rotation, a.root.position)), 1e-5, "root at " + second);
    assert.ok(Q.angle(b.root.rotation, Q.multiply(TURNED.rotation, a.root.rotation)) < 1e-3);
  }
});

test("each order of rests ends low on what its last rest bears on", () => {
  const routes: readonly (readonly [Route, Reader.IContact["part"]])[] = [
    [[{ posture: "kneel", time: "knees" }, { posture: "sitSide", time: "seat", legs: "right", touches: ["palmLeft", "hipLeft"] },
      { posture: "lateralLeft", time: "back" }], "back"],
    [[{ posture: "kneel", time: "knees" }, { posture: "sit", time: "seat" }, { posture: "sitLong", time: "back" }], "seat"],
    [[{ posture: "sitCrossed", time: "seat" }], "seat"],
  ];
  for (const figure of FIGURES) for (const [route, part] of routes) {
    const rig: IRig = figure();
    const { at, contacts } = lie(rig, TURNED, route);
    assert.ok(contacts.some((contact): boolean => contact.part === part && contact.end === 4), part + " does not bear at the end");
    assert.deepEqual(at(3, false).root, at(4, true).root);
    const [high, low] = [at(0, false), at(4, true)].map((pose): number => pelvis(rig, pose).y - TURNED.position.y);
    assert.ok(low! > 0 && low! < high! / 2, high + " to " + low);
  }
});

test("a side seat folds the legs to the stated side", () => {
  const rig: IRig = floorFigure();
  function flexions(legs: "left" | "right"): readonly (number | null | undefined)[] {
    const joints = lie(rig, ORIGIN, [{ posture: "kneel", time: "knees" }, { posture: "sitSide", time: "seat", legs }]).at(4, true).joints;
    return [legs, legs === "left" ? "right" : "left"].flatMap((side) => ["UpperLeg", "LowerLeg"].flatMap((name) => {
      const joint = joints.find(({ bone }): boolean => bone === side + name)!;
      return [joint.flexion, joint.abduction, joint.twist];
    }));
  }
  assert.deepEqual(flexions("left"), flexions("right"));
  // The outer knee is square, and the other one folds further.
  assert.equal(flexions("right")[3], 90);
  assert.ok(flexions("right")[9]! > 90);
});

test("the law refuses stages out of order, a rise and a touch that nothing makes", () => {
  const rig: IRig = floorFigure();
  assert.equal(run(rig, ORIGIN, SUPINE, { ...TIMES, seat: 1 }).success, false);
  assert.equal(run(rig, ORIGIN, [{ posture: "sit", time: "knees" }, { posture: "kneel", time: "seat" }]).success, false);
  assert.equal(run(rig, ORIGIN, [{ posture: "supine", time: "knees", touches: ["crown"] }]).success, false);
  assert.equal(run(rig, ORIGIN, SUPINE, TIMES, "lying").success, false);
});

test("a body that would tip over its heels sits down only when it may fall", () => {
  const rig: IRig = floorFigure({ weighed: true });
  // The hips land a leg behind the heels, so the centre of mass leaves the feet.
  assert.equal(run(rig, ORIGIN, [{ posture: "sitLong", time: "seat" }]).success, false);
  assert.equal(run(rig, ORIGIN, [{ posture: "sitLong", time: "seat", balance: "free" }]).success, true);
});

test("a body that lies bears on both sides of its centre of mass", () => {
  // Flat on its back this figure would stand on its pelvis alone, for its head and chest are slighter.
  const rig: IRig = floorFigure({ weighed: true, chest: 0.1 });
  for (const posture of ["supine", "prone"] as const) {
    const { root, joints } = lie(rig, TURNED, [{ posture, time: "back", balance: "free" }]).at(4, true);
    const bones = rig.resolve!({ skeleton: "figure", root: null, joints: [...joints] });
    for (const name of ["hips", "head"])
      assert.ok(Math.abs(prepareFloorLowest(rig, (bone): boolean => bone === name)!(root, bones) - TURNED.position.y)
        <= Film.FILM_REFINEMENT + 1e-9, name + " does not bear " + posture);
    const [hips, centre, head] = [rigSite(rig, bones, "hips")!.position, null, rigSite(rig, bones, "head")!.position].map((point) =>
      point ? V.add(root.position, Q.rotateVector(root.rotation, point)) : prepareSupportBalanceModel(rig)!.enclosure(root, bones)!.center);
    const way: IAutoMovieVector3 = V.horizontal(V.subtract(head!, hips!));
    const share: number = V.dot(V.subtract(centre!, hips!), way) / V.dot(way, way);
    assert.ok(share > 0 && share < 1, "the centre lies at " + share);
  }
});
