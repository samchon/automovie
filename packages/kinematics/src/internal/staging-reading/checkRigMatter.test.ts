import type { IAutoMovieRig, IAutoMovieRigLoose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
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

test("matter keeps a share of its dent", (): void => {
  const sand = (keeps: number): IAutoMovieRig => ({ ...drawRig([-1]), materials: [{ id: "sand", pressed: { area: 0.01, rows: [{ force: 300, depth: 0.02 }], greatest: 0.1, keeps } }] });
  assert.deepEqual([0, 0.7, 1, 1.1, -0.1].map((keeps) => faults(sand(keeps)).length), [0, 0, 0, 1, 1]);
});

test("what loose matter states has a size that matter can have", (): void => {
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
  const panel = (friction: number) => of({ ...sheet, panels: [{ from: 0, count: 1, friction }] });
  assert.deepEqual(panel(0), []);
  assert.deepEqual(panel(0.5), []);
  assert.deepEqual(panel(-0.1), [["range", "panels.0.friction"]]);
  assert.deepEqual(of({ ...cord, begin: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 2, 0), lag: 0.3 }), []);
  assert.deepEqual(of({ ...cord, begin: Float64Array.of(0, 0, 0) }), [["range", "begin"]]);
  assert.deepEqual(of({ ...cord, lag: 0 }), [["range", "lag"]]);
  assert.deepEqual(of({ ...cord, flat: { out: Float64Array.of(0, 1, 0, 0, 1, 0), bend: 1, thickness: 0 } }), [["range", "flat.thickness"]]);
  assert.deepEqual(of({ ...sheet, open: 0.6, weaker: [{ points: Uint32Array.of(0, 2), breaks: 0.05 }] }), []);
  assert.deepEqual(of({ ...sheet, open: 1, weaker: [{ points: Uint32Array.of(0, 9, 8), breaks: 0 }] }), [["range", "open"], ["range", "weaker.0.points.1"], ["range", "weaker.0.breaks"]]);
});

test("a body weighs what its loose matter carries, and a wrong one of these is told", (): void => {
  const bare: IAutoMovieRig = drawRig([-1]);
  const rig = (carries: Extract<IAutoMovieRigLoose, { type: "cord" }>["carries"]): IAutoMovieRig => ({
    ...bare, materials: [{ id: "stuff" }],
    links: bare.links.map((link) => ({ ...link, mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } } })),
    loose: [{
      type: "cord", id: "chain", material: "stuff", damping: 0.1, fixed: [{ link: "l0", points: Uint32Array.of(0) }], closed: false,
      radius: 0.001, density: 0.05, stretch: null, bend: 0, twist: 0, rest: Float64Array.of(0, 0, 0, 0, -1, 0, 0, -2, 0), carries,
    }],
  });
  const weigh = (one: IAutoMovieRig): number | null => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: one })).mass;
  // Two metres of chain weigh 0.1 kilograms, and the pendant 0.25.
  const found: number | null = weigh(rig([{ part: "pendant", points: [{ index: 2, weight: 1 }], mass: 0.25, reach: 0.004 }]));
  assert.ok(found !== null && Math.abs(found - 1.35) < 1e-9, `${found}`);
  assert.deepEqual(
    faults(rig([{ part: "pendant", points: [{ index: 2, weight: 1 }], mass: 0, reach: -1 }])),
    [["range", "carries.0.mass"], ["range", "carries.0.reach"]],
  );
  assert.deepEqual(faults(rig([{ part: "pendant", points: [{ index: 7, weight: 1 }] }])), [["range", "carries.0.points.0.index"]]);
});

test("RD13: measureLoose sweeps sheet panels once instead of scanning panels per triangle", (): void => {
  const cols: number = 32;
  const rest: Float64Array = new Float64Array((cols + 1) * 2 * 3);
  for (let i: number = 0; i <= cols; ++i) {
    rest[6 * i] = i;
    rest[6 * i + 1] = 0;
    rest[6 * i + 2] = 0;
    rest[6 * i + 3] = i;
    rest[6 * i + 4] = 0;
    rest[6 * i + 5] = 1;
  }
  const triangles: Uint32Array = new Uint32Array(cols * 2 * 3);
  for (let i: number = 0; i < cols; ++i) {
    const a: number = 2 * i;
    const b: number = 2 * i + 1;
    const c: number = 2 * i + 2;
    const d: number = 2 * i + 3;
    triangles[6 * i] = a;
    triangles[6 * i + 1] = c;
    triangles[6 * i + 2] = d;
    triangles[6 * i + 3] = a;
    triangles[6 * i + 4] = d;
    triangles[6 * i + 5] = b;
  }
  let panelFromReads: number = 0;
  const panels = Array.from({ length: cols }, (_, i) => ({
    get from(): number {
      ++panelFromReads;
      return 2 * i;
    },
    count: 2,
    density: 0.5,
  }));
  const bare: IAutoMovieRig = drawRig([-1]);
  const rig: IAutoMovieRig = {
    ...bare,
    materials: [{ id: "stuff" }],
    links: bare.links.map((link) => ({
      ...link,
      mass: { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } },
    })),
    loose: [{
      type: "sheet",
      id: "strip",
      material: "stuff",
      damping: 0.1,
      fixed: [{ link: "l0", points: Uint32Array.of(0) }],
      thickness: 0.001,
      density: 0.25,
      stretch: 100,
      shear: 40,
      bend: 0,
      rest,
      triangles,
      panels,
    }],
  };
  const admitted = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
  // Total area is cols * 1 m^2, panel density 0.5 -> mass = 0.5 * cols.
  assert.ok(admitted.mass !== null && Math.abs(admitted.mass - 0.5 * cols) < 1e-9, `${admitted.mass}`);
  // Sweeping panels once reads `from` at most 3 * cols times (checkRigLoose + measureLoose), never O(T * P) (~1000+).
  assert.ok(panelFromReads <= cols * 4, `expected O(P) panel reads, got ${panelFromReads}`);
});
