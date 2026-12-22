import { vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRetainedProps } from "../performance/retainedProps";
import type { IRig } from "../performance/retainedRigs";
import type { IArmTrack } from "./IArmTrack";
import { prepareMaterialGrip } from "./prepareMaterialGrip";

type Grip = Extract<IHumanAction.Part, { type: "gripOn" }>["props"];
type Goal = Extract<NonNullable<Grip["stages"]>[number], { type: "goal" }>["goal"];

const zero: Vector = { x: 0, y: 0, z: 0 };
const upright = { ...zero, w: 1 };
const cloth: IRetainedProps["declarations"][number] = { id: "cloth", frame: { position: zero, rotation: upright }, points: {},
  soft: { type: "textile", columns: 2, rows: 2, friction: 0.4, solver: {
    fixedStepDuration: 1 / 480, referenceSpeed: 0.6, maxSteps: 4000,
    gravity: { x: 0, y: -9.80665, z: 0 }, drag: 0.3, iterations: 4,
    stiffness: { structural: 1, shear: 0.8, bend: 0.2 },
  } } };
const rig: IRig = { parents: new Map(), sites: new Map([
  ["gripRight", { bone: "rightHand", frame: { position: zero, rotation: upright } }],
]) };
const bones: IAutoMovieResolvedBone[] = [];
for (const [bone, y] of [["rightUpperArm", 1.4], ["rightLowerArm", 1.1], ["rightHand", 0.85]] as const)
  bones[Index[bone]] = { bone, localRotation: upright, worldRotation: upright, worldPosition: { ...zero, y } };
const subject: Reader.ISubject = {
  id: "a", bones, root: { position: zero, rotation: upright }, motion: null, placement: null, frames: [], clinical: null,
  polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
};
const row: Reader.IAction = {
  performer: "a", action: "fold", program: "fold", occurrence: { root: "fold", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, decisive: null, events: [],
  instants: ["start", "grasped", "released", "end"].map((name, filmSecond) => ({ name, filmSecond })),
};

function prepare(change: Partial<Grip>, goal: Partial<Goal>) {
  const arms: IArmTrack[] = [];
  const result = prepareMaterialGrip({
    row, arms, props: { declarations: [cloth], sites: new Map() }, rigs: new Map([["a", rig]]),
    times: new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond])),
    base: () => subject, moving: () => false,
    resolve: (target) => target.type === "world" ? { success: true, value: target.transform } : assert.fail("a world place"),
  }, {
    side: "right", time: "grasped", release: "released", back: "end",
    target: { type: "material", entity: "cloth", particle: 0 },
    stages: [{ type: "goal", start: "grasped", goal: {
      effector: { type: "hand", side: "right", surface: "grip" }, align: "frame",
      target: { type: "world", transform: turned }, ...goal,
    } }],
    ...change,
  }, cloth, [], 3);
  return { result, arms };
}
/** A quarter turn about +Y, which takes +X to -Z. */
const turned: Frame = { position: { x: 0.2, y: 1.1, z: 0.3 }, rotation: { ...zero, y: Math.SQRT1_2, w: Math.SQRT1_2 } };

test("an offset of a material stage lies in the frame of its target", () => {
  const { result, arms } = prepare({}, { offset: { position: { ...zero, x: 0.1 }, rotation: upright } });
  assert.ok(result.success, result.success ? undefined : JSON.stringify(result.errors));
  const held = arms.find(({ start, end }) => start <= 1.5 && 1.5 < end)!.at({ filmSecond: 1.5 }, subject);
  assert.ok(vclose(held!.position, { x: 0.2, y: 1.1, z: 0.2 }, 1e-12));
});

test("a material grip refuses by name what no law of the pinch reads", () => {
  for (const [field, change] of [
    ["along", { along: 0.5 }], ["arrive", { arrive: "moving" }], ["recourse", { recourse: ["lean"] }], ["grip", { grip: "power" }],
  ] as const) {
    const { result } = prepare(change, {});
    assert.ok(!result.success && result.errors[0]!.value === field, field);
  }
  for (const [field, change] of [
    ["setback", { setback: 0.1 }], ["delay", { delay: 0.2 }], ["track", { track: "live" }],
  ] as const) {
    const { result } = prepare({}, change);
    assert.ok(!result.success && result.errors[0]!.value === field, field);
  }
});
