import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { type IRig, rigSite } from "../performance/retainedRigs";
import { floorFigure } from "../test/floor-descent/floorFigure";
import { prepareCrawl } from "./prepareCrawl";
import { prepareLieDown } from "./prepareLieDown";
import { prepareLongRoll } from "./prepareLongRoll";

type LieDown = Extract<IHumanAction.Part, { type: "lieDown" }>;
type Crawl = Extract<IHumanAction.Part, { type: "crawl" }>;

const ORIGIN: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const TURNED: IAutoMovieRigidTransform = { position: { x: 2, y: 0.5, z: -3 }, rotation: Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(37) };

/** An average figure, a small one and one with long legs. */
const FIGURES: readonly (() => IRig)[] = [() => floorFigure(), () => floorFigure(0.6), () => floorFigure(1, 1.2)];

function act(part: IHumanAction.Part, times: Readonly<Record<string, number>>, entryBase: Reader.IAction["entryBase"], end: number): IHumanAction {
  return { parts: [part], row: {
    action: "floor", performer: "a", program: "floor", occurrence: { root: "floor", path: [], iterations: [] }, role: null, overlay: null,
    entry: 0, interval: { start: 0, end }, entryBase, exitBase: "lying", defaults: [], variations: [], requested: undefined, events: [],
    decisive: null, instants: Object.entries(times).map(([name, filmSecond]) => ({ name, filmSecond })),
  } };
}
function value(result: ReturnType<typeof prepareLieDown>): ISupportTrack {
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}
function near(a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number, message: string): void {
  assert.ok(V.distance(a, b) <= tolerance, message + ": " + V.distance(a, b));
}

const SUPINE: LieDown = { type: "lieDown", props: { start: "start", route: [
  { posture: "kneel", time: "knees", lead: "right" },
  { posture: "sitSide", time: "seat", legs: "left", touches: ["palmRight", "hipRight"] },
  { posture: "supine", time: "back" },
] } };
const TIMES = { start: 0, knees: 1, seat: 2, back: 3 };

function lie(rig: IRig, placement: IAutoMovieRigidTransform, part: LieDown = SUPINE, times: Readonly<Record<string, number>> = TIMES): ISupportTrack {
  return value(prepareLieDown(act(part, times, "standing", 4), part, rig, placement, []));
}

test("a body goes from its feet to its back over a palm, with a support at every instant", () => {
  for (const figure of FIGURES) {
    const rig: IRig = figure();
    const { at, contacts, pins } = lie(rig, ORIGIN);
    for (let second: number = 0; second <= 4; second += 0.05)
      assert.ok(contacts.some(({ start, end }): boolean => start <= second && second <= end), "no support at " + second);
    const palm = contacts.find(({ part }): boolean => part === "rightHand")!;
    const seat = contacts.find(({ part }): boolean => part === "seat")!;
    assert.ok(palm.start < seat.start && seat.start <= palm.end);
    // The right knee leads and the left one lands with the stage.
    const knees = ["rightLowerLeg", "leftLowerLeg"].map((name) => contacts.find(({ part }): boolean => part === name)!.start);
    assert.deepEqual(knees, [0.5, 1]);
    // The root moves without a step.
    for (const second of [0.5, 1, 1.5, 2, 3]) near(at(second, true).root.position, at(second, false).root.position, 1e-12, "step at " + second);
    // A borne limb keeps its place.
    for (const { part, start, end } of contacts) {
      const limb = part === "rightHand" ? "rightArm" : part === "leftFoot" && start === 0 ? "leftLeg" : undefined;
      if (!limb || !(start < end)) continue;
      const first = at(start, false).limbs[limb]!;
      assert.equal(first.reach, "exact");
      near(at((start + end) / 2, false).limbs[limb]!.point, first.point, 1e-12, part);
    }
    for (const pin of pins!) {
      const places = [pin.start, (pin.start + pin.end) / 2, pin.end].map((filmSecond) => pin.at({ filmSecond, side: "left" })!.position!);
      for (const place of places) near({ ...place, y: 0 }, { ...places[0]!, y: 0 }, 1e-12, pin.bone);
    }
    // Flat on the back the hips are a radius over the floor and look up.
    const { root } = at(4, true);
    assert.ok(Math.abs(Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 }).y - 1) < 1e-12);
    const back = rigSite(rig, rig.resolve!({ skeleton: "figure", root: null, joints: [...at(4, true).joints] }), "hips")!;
    assert.ok(Math.abs(root.position.y + Q.rotateVector(root.rotation, back.position).y - 0.12 * rig.stature! / 1.8) < 1e-12);
  }
});

test("a turned and moved entry turns and moves the whole way with it", () => {
  const rig: IRig = floorFigure();
  const plain: ISupportTrack = lie(rig, ORIGIN), turned: ISupportTrack = lie(rig, TURNED);
  for (const second of [0, 0.3, 0.7, 1.4, 1.8, 2.5, 3, 4]) {
    const a = plain.at(second, false), b = turned.at(second, false);
    near(b.root.position, V.add(TURNED.position, Q.rotateVector(TURNED.rotation, a.root.position)), 1e-9, "root at " + second);
    assert.ok(Q.angle(b.root.rotation, Q.multiply(TURNED.rotation, a.root.rotation)) < 1e-5);
    for (const limb of ["leftArm", "rightArm", "leftLeg", "rightLeg"] as const) {
      const from = a.limbs[limb], to = b.limbs[limb];
      assert.equal(from?.reach, to?.reach);
      if (from && to) near(to.point, V.add(TURNED.position, Q.rotateVector(TURNED.rotation, from.point)), 1e-9, limb);
    }
  }
});

test("every other floor posture is reached from the feet", () => {
  const routes: readonly LieDown["props"]["route"][] = [
    [{ posture: "kneel", time: "knees" }, { posture: "quadruped", time: "seat" }, { posture: "prone", time: "back" }],
    [{ posture: "kneel", time: "knees" }, { posture: "sitSide", time: "seat", legs: "right", touches: ["palmLeft"] }, { posture: "lateralLeft", time: "back" }],
    [{ posture: "kneel", time: "knees" }, { posture: "sit", time: "seat" }, { posture: "sitLong", time: "back" }],
  ];
  for (const figure of FIGURES) for (const route of routes) {
    const rig: IRig = figure();
    const { at, contacts } = lie(rig, TURNED, { type: "lieDown", props: { start: "start", route } });
    const last = contacts.filter(({ end }): boolean => end === 4);
    assert.ok(last.length > 0);
    assert.deepEqual(at(3, false).root, at(4, true).root);
    // The root stands at the soles, so the pelvis tells how low the body is.
    const heights: readonly number[] = [at(0, false), at(4, true)].map(({ root, joints }): number => {
      const hips = rigSite(rig, rig.resolve!({ skeleton: "figure", root: null, joints: [...joints] }), "hips")!;
      return root.position.y + Q.rotateVector(root.rotation, hips.position).y - TURNED.position.y;
    });
    assert.ok(heights[1]! > 0 && heights[1]! < heights[0]! / 2, heights.join(" to "));
  }
  const rig: IRig = floorFigure();
  assert.equal(prepareLieDown(act(SUPINE, { ...TIMES, seat: 1 }, "standing", 4), SUPINE, rig, ORIGIN, []).success, false);
});

test("crawl cycles repeat, and what bears stays while the trunk goes on", () => {
  const cycles = { count: 3, stride: 0.4, lift: 0.04, start: "start", settled: "down", end: "end", pairing: "diagonal" } as const;
  const times = { start: 0, down: 1, end: 4 };
  for (const figure of FIGURES) for (const rear of ["knee", "foot"] as const) {
    const part: Crawl = { type: "crawl", props: { ...cycles, rear } };
    const { at, contacts, pins } = value(prepareCrawl(act(part, times, "standing", 4), part, figure(), TURNED, [], new Map(Object.entries(times))));
    const stride: IAutoMovieVector3 = Q.rotateVector(TURNED.rotation, { x: 0, y: 0, z: 0.4 });
    for (const offset of [0, 0.2, 0.5, 0.8, 1])
      near(at(3 + offset, false).root.position, V.addScaled(at(1 + offset, false).root.position, stride, 2), 1e-12, "cycle at " + offset);
    // Two supports bear through every half cycle, and they are diagonal.
    const held = contacts.filter(({ start, end }): boolean => start <= 1.25 && 1.25 <= end).map(({ part: name }) => name).sort();
    assert.deepEqual(held, rear === "knee" ? ["leftLowerLeg", "rightHand"] : ["leftFoot", "rightHand"]);
    // A swinging hand is lifted halfway, and lands half a stride ahead of the trunk.
    const swing = at(1.25, false).limbs.leftArm!, landed = at(1.5, false).limbs.leftArm!;
    assert.equal(swing.reach, "along");
    assert.ok(Math.abs(swing.point.y - landed.point.y - 0.04) < 1e-12);
    if (rear === "knee") assert.ok(pins!.some(({ start, end, at: read }): boolean =>
      start === 1 && end === 1.5 && read({ filmSecond: 1.25 })?.reach === "along"));
  }
});

test("a body with its chest up walks on its hands and soles at the stated height", () => {
  const times = { start: 0, down: 1, end: 3 };
  const part: Crawl = { type: "crawl", props: { count: 2, lift: 0.04, start: "start", settled: "down", end: "end", rear: "foot",
    pairing: "diagonal", chest: "up", to: { x: 0, y: 0, z: -0.6 }, height: 0.2 } };
  for (const figure of FIGURES) {
    const rig: IRig = figure();
    const { at } = value(prepareCrawl(act(part, times, "standing", 3), part, rig, ORIGIN, [], new Map(Object.entries(times))));
    const first = at(1, false), last = at(3, true);
    assert.ok(Q.rotateVector(first.root.rotation, { x: 0, y: 0, z: 1 }).y > 0);
    near(last.root.position, V.add(first.root.position, { x: 0, y: 0, z: -0.6 }), 1e-12, "way");
    const hips = rigSite(rig, rig.resolve!({ skeleton: "figure", root: null, joints: [...first.joints] }), "hips")!;
    assert.ok(Math.abs(first.root.position.y + Q.rotateVector(first.root.rotation, hips.position).y - 0.2 * rig.stature!) < 1e-9);
  }
});

test("a crab walk refuses a leading end that its way contradicts", () => {
  const times = { start: 0, down: 1, end: 3 };
  const rig: IRig = floorFigure();
  function plays(lead: "feet" | "head", to: IAutoMovieVector3): boolean {
    const part: Crawl = { type: "crawl", props: { count: 2, lift: 0.04, start: "start", settled: "down", end: "end", rear: "foot",
      pairing: "diagonal", chest: "up", to, lead, height: 0.2 } };
    return prepareCrawl(act(part, times, "standing", 3), part, rig, ORIGIN, [], new Map(Object.entries(times))).success;
  }
  const back: IAutoMovieVector3 = { x: 0, y: 0, z: -0.6 }, ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 0.6 };
  assert.deepEqual([plays("head", back), plays("feet", back), plays("head", ahead)], [true, false, false]);
  assert.equal(plays("feet", { x: 0.6, y: 0, z: 0 }), false);
});

test("a lying body turns over and refuses touches and a fall on the way", () => {
  const supine: IAutoMovieRigidTransform = { position: { x: 0, y: 0.2, z: 0 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90) };
  const rig: IRig = floorFigure();
  function turn(stage: Partial<LieDown["props"]["route"][number]>): boolean {
    const part: LieDown = { type: "lieDown", props: { start: "start", route: [
      { posture: "lateralLeft", time: "end", ...stage } as LieDown["props"]["route"][number]] } };
    return prepareLongRoll(act(part, { start: 0, end: 2 }, "lying", 2), part, rig, supine, []).success;
  }
  assert.equal(turn({ balance: "static" }), true);
  assert.equal(turn({ balance: "free" }), false);
  assert.equal(turn({ touches: ["palmLeft"] }), false);
});

test("a long roll always bears on a part and moves by its height times its rate", () => {
  const times = { start: 0, end: 2 };
  for (const figure of FIGURES) for (const turns of [0.25, 1, -1.5]) {
    const rig: IRig = figure();
    const supine: IAutoMovieRigidTransform = { position: { x: 0, y: 0.2, z: 0 }, rotation: Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90) };
    const part: Extract<IHumanAction.Part, { type: "tumble" }> = { type: "tumble", props: { axis: "long", turns, start: "start", end: "end" } };
    const { at, contacts } = value(prepareLongRoll(act(part, times, "lying", 2), part, rig, supine, []));
    const ground: number = (contacts[0]!.support as { height: number }).height;
    for (let second: number = 0; second <= 2; second += 0.05) {
      assert.ok(contacts.some(({ start, end }): boolean => start <= second + 1e-9 && second - 1e-9 <= end), "no support at " + second);
      const { root, velocity, angularVelocity } = at(second, false);
      const level: number = Math.hypot(velocity!.x, velocity!.z);
      assert.ok(Math.abs(level - (root.position.y - ground) * V.length(angularVelocity)) < 1e-12);
    }
  }
});
