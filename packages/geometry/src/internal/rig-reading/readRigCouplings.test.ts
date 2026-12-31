import type { IAutoMovieRig, IAutoMovieRigCoupling, IAutoMovieRigFreedom } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { numberRig } from "../rig-pose/numberRig";
import { openReport } from "./openReport";
import { readRigLaws } from "./readRigLaws";

const FRAME = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const [X, Y, Z] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
const between = (least: number, most: number): Pick<IAutoMovieRigFreedom, "range" | "rest"> => ({ range: { least, most }, rest: least <= 0 && most >= 0 ? 0 : least });

/** A wheel, a slide of 0.2 m, a flap and a ball beside each other, with a lever that engages them. */
const rigOf = (...couplings: readonly IAutoMovieRigCoupling[]): IAutoMovieRig => ({
  type: "rig", id: "engine", couplings,
  links: ["ground", "wheel", "slide", "flap", "ball"].map((id) => ({ id, mass: null, solids: [] })),
  joints: [
    { id: "wheel", parent: "ground", child: "wheel", frame: FRAME, motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: X, range: null, rest: 0 }] } },
    { id: "slide", parent: "ground", child: "slide", frame: FRAME, motion: { type: "axes", axes: [{ id: "way", motion: "slide", direction: Y, ...between(-0.2, 0) }] } },
    { id: "flap", parent: "ground", child: "flap", frame: FRAME, motion: { type: "axes", axes: [{ id: "open", motion: "turn", direction: X, ...between(0, 90) }] } },
    { id: "ball", parent: "ground", child: "ball", frame: FRAME, motion: { type: "ball", axis: Y, side: Z, x: between(-60, 60), y: between(-60, 60), twist: between(-30, 30) } },
  ],
  channels: [{ id: "lever", unit: "share", ...between(0, 1) }],
});
const faults = (...couplings: readonly IAutoMovieRigCoupling[]): readonly unknown[] => {
  const report = openReport();
  const { couplings: read } = readRigLaws(rigOf(...couplings), report);
  assert.equal(read.length, couplings.length);
  return report.errors.map(({ kind, reason }) => [kind, reason]);
};

const engaged = { while: [{ coordinate: { of: "lever" }, range: { least: 0.5, most: 1 } }] } as const;
const rod: IAutoMovieRigCoupling = { type: "rod", id: "rod", leader: { of: "wheel" }, follower: { of: "slide" }, crank: 0.05, rod: 0.16 };
const swing: IAutoMovieRigCoupling = { type: "swing", id: "swing", ball: "ball", from: Y, follower: { of: "flap" }, rows: [{ angle: 0, follower: 0 }, { angle: 30, follower: 0 }, { angle: 90, follower: 40 }] };
const table = (low: number, high: number): Extract<IAutoMovieRigCoupling, { type: "table" }> => (
  { type: "table", id: "table", leader: { of: "wheel" }, follower: { of: "flap" }, rows: [{ leader: 0, follower: low }, { leader: 180, follower: high }, { leader: 360, follower: low }], repeats: true });

test("a closed follower must return to its initial value even when engagement is conditional", () => {
  const cycle = { ...table(12, 36), ...engaged, closed: true } as const;
  assert.deepEqual(faults(cycle), []);
  const rows = [...cycle.rows.slice(0, 2), { leader: 360, follower: 11 }];
  const report = openReport();
  const read = readRigLaws(rigOf(rod, { ...cycle, rows }), report);
  assert.deepEqual(report.errors.map(({ kind, segments, value }) => [kind, segments, value]), [
    ["range", ["couplings", 1, "rows", 2, "follower"], 11],
  ]);
  assert.deepEqual(read.couplings.map(({ type }) => type), ["rod"]);
  assert.deepEqual(faults({ ...table(12, 36), ...engaged, rows }), []);
});

test("a law is read alike whether it always binds, for a while or one way", (): void => {
  for (const law of [rod, swing, table(0, 40)]) {
    assert.deepEqual(faults(law), []);
    assert.deepEqual(faults({ ...law, ...engaged }), []);
  }
  for (const law of [rod, table(0, 40)])
    for (const toward of ["greater", "smaller"] as const)
      assert.deepEqual(faults({ ...law, oneWay: { toward } } as IAutoMovieRigCoupling), []);
});

test("whoever draws a rig and whoever moves it read the same laws", (): void => {
  const sum: IAutoMovieRigCoupling = {
    type: "sum", id: "sum", range: { least: 0, most: 0 }, holds: { of: "flap" },
    terms: [
      { coordinate: { of: "flap" }, factor: -1 },
      { coordinate: { of: "wheel" }, factor: 2, table: { rows: [{ at: 0, value: 0 }, { at: 360, value: 10 }], repeats: true } },
      { coordinate: { of: "ball", axis: "twist" }, factor: 0.5, times: { of: "lever" } },
    ],
  };
  const base: IAutoMovieRig = rigOf(rod, swing, table(0, 40), sum);
  const rows = [{ at: 0, least: 0, most: 30 }, { at: 1, least: 0, most: 90 }];
  const rig: IAutoMovieRig = {
    ...base,
    joints: base.joints!.map((joint) => (joint.id === "flap" && joint.motion.type === "axes"
      ? { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, rangeBy: { coordinate: { of: "lever" }, rows } })) } }
      : joint)),
  };
  const { layout, coordinates, couplings } = readRigLaws(rig, openReport());
  assert.equal(couplings.length, 4);
  assert.ok(coordinates.some(({ by }) => by !== null));
  assert.deepEqual(numberRig(rig), { rig, links: layout.links, coordinates, couplings });
});

test("a coordinate stands in a sum once by itself and once for each that multiplies it", (): void => {
  type Term = Extract<IAutoMovieRigCoupling, { type: "sum" }>["terms"][number];
  const lever: Term = { coordinate: { of: "lever" }, factor: 40 };
  const yields: Term = { ...lever, factor: -40, times: { of: "slide" } };
  const bent: Term = { ...lever, factor: 1, table: { rows: [{ at: 0, value: 0 }, { at: 1, value: 5 }] } };
  const read = (least: number, ...terms: readonly Term[]): readonly unknown[] => {
    const report = openReport();
    readRigLaws(rigOf({ type: "sum", id: "sum", range: { least, most: least }, terms: [{ coordinate: { of: "flap" }, factor: -1 }, ...terms] }), report);
    return report.errors.map(({ kind, reason }) => [kind, reason]);
  };
  assert.deepEqual(read(0, lever, yields), []);
  assert.deepEqual(read(0, lever, bent), []);
  // The lever gives 40 at most and the slide of -0.2 adds a fifth of that, so no pose gives 49.
  assert.deepEqual(read(47, lever, yields), []);
  assert.deepEqual(read(49, lever, yields), [["conflict", "No pose reaches the range of the sum."]]);
  const twice = [["duplicate", '"lever" stands in the sum already.']];
  assert.deepEqual(read(0, lever, lever), twice);
  assert.deepEqual(read(0, lever, yields, yields), twice);
});

test("a law beyond its follower is refused, also while it binds for a while alone", (): void => {
  const beyond = [["conflict", "No value of the coupling can be taken."]];
  for (const law of [table(100, 120), table(-40, -20)]) {
    assert.deepEqual(faults(law), beyond);
    assert.deepEqual(faults({ ...law, ...engaged }), beyond);
  }
});

test("a follower that may run ahead of its law meets one that lies behind its range", (): void => {
  const ways = (law: ReturnType<typeof table>): readonly number[] =>
    (["greater", "smaller"] as const).map((toward) => faults({ ...law, oneWay: { toward } }).length);
  assert.deepEqual(ways(table(-40, -20)), [0, 1]);
  assert.deepEqual(ways(table(100, 120)), [1, 0]);
});

test("a short connecting rod names its follower and leader joints (#8840)", (): void => {
  const shortRod: IAutoMovieRigCoupling = {
    type: "rod",
    id: "short-rod",
    leader: { of: "wheel" },
    follower: { of: "slide" },
    crank: 0.04,
    rod: 0.03,
  };
  const report = openReport();
  const { couplings: read } = readRigLaws(rigOf(shortRod), report);
  assert.equal(read.length, 0);
  const finding = report.errors.find(
    (err) => err.kind === "range" && err.segments.join(".") === "couplings.0.rod",
  );
  assert.ok(finding, JSON.stringify(report.errors));
  assert.equal(finding.value, 0.03);
  assert.ok(finding.reason.includes('"slide"'), finding.reason);
  assert.ok(finding.reason.includes('"wheel"'), finding.reason);
  assert.ok(finding.fix.includes('"slide"'), finding.fix);

  // Offset adds to the required minimum rod length.
  const offsetReport = openReport();
  readRigLaws(
    rigOf({ ...shortRod, id: "offset-rod", rod: 0.055, offset: 0.02 }),
    offsetReport,
  );
  const offsetFinding = offsetReport.errors.find(
    (err) => err.kind === "range" && err.segments.join(".") === "couplings.0.rod",
  );
  assert.ok(offsetFinding, JSON.stringify(offsetReport.errors));
  assert.ok(offsetFinding.reason.includes('"slide"'), offsetFinding.reason);
});
