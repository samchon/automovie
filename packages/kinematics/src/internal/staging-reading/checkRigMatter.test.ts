import type { IAutoMovieRig, IAutoMovieRigFreedom, IAutoMovieRigLoose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { drawRig } from "../test/drawRig";
import { refuseStaged } from "../test/refuseStaged";

const faults = (rig: IAutoMovieRig): readonly unknown[] => {
  const answer = AutoMovieKinematicsRigAdmission.admit({ rig });
  return answer.success ? [] : refuseStaged(answer).map(({ kind, segments }) => [kind, segments.slice(2).join(".")]);
};

test("a joint and a loop bear a force and a moment above nothing", (): void => {
  const rig: IAutoMovieRig = drawRig([-1, 0, 1]);
  const [first, ...others] = rig.joints!;
  assert.deepEqual(faults({ ...rig, joints: [{ ...first!, breaks: { force: 900, moment: 40 } }, ...others] }), []);
  assert.deepEqual(faults({ ...rig, joints: [{ ...first!, breaks: { force: 0, moment: -1 } }, ...others] }), [["range", "breaks.force"], ["range", "breaks.moment"]]);
  const loop: NonNullable<IAutoMovieRig["couplings"]>[number] = { type: "loop", id: "mortar", a: "l2", b: "l0", hold: { y: { type: "held", value: 2 } }, breaks: { force: 0 } };
  assert.deepEqual(faults({ ...rig, couplings: [loop] }), [["range", "breaks.force"]]);
});

test("rows of a passive push rise, and matter keeps a share of its dent", (): void => {
  const pushed = (passive: IAutoMovieRigFreedom["passive"]): IAutoMovieRig => drawRig([-1, 0], () => (passive ? { passive } : {}));
  const rising = [{ at: -10, push: 2 }, { at: 0, push: -1 }, { at: 10, push: 1 }];
  assert.deepEqual(faults(pushed({ byValue: rising, bySpeed: rising })), []);
  assert.deepEqual(faults(pushed({ byValue: rising.slice(0, 1), bySpeed: [...rising].reverse() })), [["range", "motion.axes.0.passive.byValue"], ["range", "motion.axes.0.passive.bySpeed.1.at"]]);
  const sand = (keeps: number): IAutoMovieRig => ({ ...drawRig([-1]), materials: [{ id: "sand", pressed: { area: 0.01, rows: [{ force: 300, depth: 0.02 }], greatest: 0.1, keeps } }] });
  assert.deepEqual([0, 0.7, 1, 1.1, -0.1].map((keeps) => faults(sand(keeps)).length), [0, 0, 0, 1, 1]);
});

test("a list along loose matter has an entry for each point, each of a size that matter can have", (): void => {
  const fixed = [{ link: "l0", points: Uint32Array.of(0) }];
  const cord: Extract<IAutoMovieRigLoose, { type: "cord" }> = {
    type: "cord", id: "rod", material: "stuff", damping: 0.1, fixed, closed: false, radius: 0.01, density: 0.2, stretch: 900, bend: 1, twist: 1,
    rest: Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0),
  };
  const sheet: Extract<IAutoMovieRigLoose, { type: "sheet" }> = {
    type: "sheet", id: "net", material: "stuff", damping: 0.1, fixed, thickness: 0.001, density: 0.3, stretch: 100, shear: 40, bend: 0,
    rest: Float64Array.of(0, 0, 0, 2, 0, 0, 2, 0, 3, 0, 0, 3), triangles: Uint32Array.of(0, 1, 2, 0, 2, 3),
  };
  const of = (loose: IAutoMovieRigLoose): readonly unknown[] => faults({ ...drawRig([-1]), materials: [{ id: "stuff" }], loose: [loose] });
  assert.deepEqual(of({ ...cord, begin: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 2, 0), varies: { radius: Float64Array.of(1, 0.5, 0.2), bend: Float64Array.of(1, 0.1, 0) } }), []);
  assert.deepEqual(of({ ...cord, begin: Float64Array.of(0, 0, 0) }), [["range", "begin"]]);
  assert.deepEqual(of({ ...cord, varies: { radius: Float64Array.of(1, 0.5), stretch: Float64Array.of(1, 0, 1), twist: Float64Array.of(1, 1, -1) } }), [
    ["range", "varies.radius"], ["range", "varies.stretch.1"], ["range", "varies.twist.2"],
  ]);
  assert.deepEqual(of({ ...sheet, open: 0.6, weaker: [{ points: Uint32Array.of(0, 2), breaks: 0.05 }] }), []);
  assert.deepEqual(of({ ...sheet, open: 1, weaker: [{ points: Uint32Array.of(0, 9, 8), breaks: 0 }] }), [["range", "weaker.0.breaks"], ["range", "weaker.0.points.1"], ["range", "open"]]);
});
