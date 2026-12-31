import type { IAutoMovieModelShapePath, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { rotateVector } from "../rotation/quaternion";
import { pathPoints } from "./pathPoints";

const axis = { x: 0.25, y: -0.5, z: 0.75 };
const end = { x: 0.5, y: 0.125, z: 0.625 };
const winding = { start: 90, turns: 1.25, radius: 0.125, rise: 0.375, segmentsPerTurn: 10 };

test("a helical spring follows the signed turn, taper and straight return at both resolutions", () => {
  for (const segmentsPerTurn of [10, 20])
    for (const sign of [-1, 1])
      for (const scale of [0.125, 1, 8]) {
        const turns = sign * winding.turns;
        const rise = sign * scale * winding.rise;
        const radius = scale * winding.radius;
        const shape: IAutoMovieModelShapePath = {
          type: "path", points: [axis, { part: null, offset: end }], round: true, radius: scale / 256,
          helix: { ...winding, radius, turns, rise, segmentsPerTurn, taper: 0.25 },
        };
        // 12.5 bars rounds up even when the winding runs backwards.
        const n = segmentsPerTurn === 10 ? 13 : 25;
        const point = (i: number): IAutoMovieVector3 => {
          if (i > n) return end;
          const phase = 2 * Math.PI * turns * i / n;
          return {
            x: axis.x - radius * Math.sin(phase),
            y: axis.y + rise * i / n,
            z: axis.z - radius * Math.cos(phase),
          };
        };
        const built = AutoMovieGeometryModel.buildForms({ shape, physical: true });
        assert.ok(built.success);
        assert.equal(built.value.length, n + 1);
        for (const [index, { frame, solid, volume, unit }] of built.value.entries()) {
          assert.ok(solid?.kind === "capsule");
          const expected = scale / 256 * (0.25 + 0.75 * Math.min(1, (index + 1) / n));
          assert.ok(Math.abs(solid.radius - expected) <= expected * 4 * Number.EPSILON);
          for (const value of [volume, unit.x, unit.y, unit.z])
            assert.ok(value > 0 && Number.isFinite(value));
          // Recover both endpoints independently from the emitted capsule.
          for (const side of [0, 1]) {
            const offset = rotateVector(frame.rotation, { x: 0, y: (2 * side - 1) * solid.halfLength, z: 0 });
            const target = point(index + side);
            for (const k of ["x", "y", "z"] as const)
              assert.ok(Math.abs(frame.translation[k] + offset[k] - target[k]) <= 1e-12);
          }
        }
      }
});

test("every chord of a winding stays by its law as closely as the stated resolution allows", () => {
  for (const [radius, rise, turns] of [[0.125, 0.375, 1.25], [2, 0.5, -3], [0.01, 4, 0.75]] as const)
    for (const segmentsPerTurn of [8, 16, 32]) {
      const points = pathPoints({ points: [axis], helix: { start: 30, turns, rise, radius, segmentsPerTurn } });
      const count: number = points.length - 1;
      assert.equal(count, Math.abs(turns) * segmentsPerTurn);
      const law = (share: number): IAutoMovieVector3 => {
        const phase = Math.PI / 6 + 2 * Math.PI * turns * share;
        return { x: axis.x + radius * Math.cos(phase), y: axis.y + rise * share, z: axis.z - radius * Math.sin(phase) };
      };
      let worst: number = 0;
      for (let i: number = 0; i < count; ++i)
        for (let j: number = 0; j <= 16; ++j) {
          const t: number = j / 16;
          const on = law((i + t) / count);
          const mixed = (k: "x" | "y" | "z"): number => points[i]![k] * (1 - t) + points[i + 1]![k] * t;
          worst = Math.max(worst, Math.hypot(mixed("x") - on.x, mixed("y") - on.y, mixed("z") - on.z));
        }
      // The middle of a chord lies the height of its arc inside, and an even course
      // between two stations never departs by more than an eighth of the bend times the squared step.
      const step: number = 2 * Math.PI / segmentsPerTurn;
      assert.ok(worst >= radius * (1 - Math.cos(step / 2)) - 1e-12, `${worst} m`);
      assert.ok(worst <= radius * step * step / 8 + 1e-12, `${worst} m`);
    }
});

test("whole turns keep both radial coordinates and partial turns keep their last station", () => {
  for (const start of [37, 2 ** 55, -(2 ** 55)]) {
    const points = pathPoints({ points: [{ part: null, offset: axis }], helix: { ...winding, start, turns: -2 } });
    assert.equal(points.length, 21);
    for (const i of [10, 20])
      assert.deepEqual(points[i], { ...points[0], y: axis.y + winding.rise * i / 20 });
  }
  const short = pathPoints({ points: [axis], helix: { ...winding, turns: 0.025 } });
  assert.equal(short.length, 2);
  assert.equal(short[1]!.y, axis.y + winding.rise);
  assert.deepEqual(pathPoints({ points: [axis, end], helix: winding }).slice(-2), [
    { x: axis.x - winding.radius, y: axis.y + winding.rise, z: axis.z }, end,
  ]);
});

test("a pipe coil leaf binds signed turns and weighs each flat-ended bar including its outlet", () => {
  const make = (turns: number, unit: string) => AutoMovieGeometryModel.assemblePart({
    id: "coil",
    bindings: { turns, pitch: 0.3, start: 180, width: 0.125, ratio: 0.5, resolution: 8 },
    units: { turns: unit, pitch: "m", start: "degrees", width: "m", ratio: "", resolution: "" },
    root: { part: {
      type: "leaf",
      ports: {},
      element: {
        color: "#708090", roughness: 0.5, weight: { type: "density", kgPerM3: 1000 },
        shape: {
          type: "path", radius: 0.01, points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0.3, z: 0 }],
          helix: {
            start: { dimension: "start" }, turns: { dimension: "turns" },
            rise: { dimension: "pitch" }, radius: { dimension: "width" },
            segmentsPerTurn: { dimension: "resolution" }, taper: { dimension: "ratio" },
          },
        },
      },
    } },
  });
  for (const turns of [-0.5, 0.5, -0.5]) {
    const built = make(turns, "");
    assert.ok(built.success, JSON.stringify(built.success || built.errors));
    const parts = built.value.model.parts;
    assert.equal(parts.length, 5);
    assert.equal(Math.sign(parts[0]!.transform!.translation.z), Math.sign(turns));
    assert.equal(Object.values(built.value.solids).flat().length, 5);
    const chord = Math.hypot(0.25 * Math.sin(Math.PI / 8), 0.075);
    const length = chord * (25 + 36 + 49 + 64) / 64 + 0.125;
    const mass = 1000 * Math.PI * 0.01 ** 2 * length;
    assert.ok(Math.abs(built.value.model.properties!.mass - mass) < 1e-12);
  }
  const wrong = make(-0.5, "m");
  assert.ok(!wrong.success && wrong.errors.some(({ kind, reason }) =>
    kind === "range" && reason.includes("received m")));
});

test("a level winding keeps the height of a remote axis without overflowing the chord midpoint", () => {
  const built = AutoMovieGeometryModel.buildForms({
    physical: true,
    shape: {
      type: "path", points: [{ ...axis, y: Number.MAX_VALUE }], radius: 0.01, round: true,
      helix: { ...winding, turns: 0.5, rise: 0 },
    },
  });
  assert.ok(built.success);
  assert.equal(built.value.length, 5);
  for (const { frame } of built.value) assert.equal(frame.translation.y, Number.MAX_VALUE);
});

test("helical paths reject invalid profiles, incompatible paths and unrepresentable windings", () => {
  const spring: IAutoMovieModelShapePath = {
    type: "path", points: [axis], radius: 0.01, helix: winding,
  };
  const invalid: Partial<IAutoMovieModelShapePath>[] = [
    { points: [] }, { points: [axis, end, axis] }, { closed: true }, { inner: 0 }, { radius: -1 },
    { radius: 2, helix: { ...winding, taper: Number.MAX_VALUE } },
    { points: [axis, { x: axis.x - winding.radius, y: axis.y + winding.rise, z: axis.z }] },
    { points: [{ center: { x: 0, y: 0 }, radii: { x: 1, y: 1 }, from: 0, to: 90 }] },
    { fixedEnds: { pull: end, offset: 0, travel: 0, segments: 2 } },
    { section: { width: 1, thickness: 1, across: axis } },
    { points: [{ ...axis, y: Number.MAX_VALUE }], helix: { ...winding, rise: Number.MAX_VALUE } },
    ...[{ radius: 0 }, { turns: 0 }, { taper: 0 }, { segmentsPerTurn: 0 },
      { segmentsPerTurn: 1.5 }, { turns: 1e12 }].map((change) => ({ helix: { ...winding, ...change } })),
  ];
  for (const change of invalid) {
    const result = AutoMovieGeometryModel.buildForms({ shape: { ...spring, ...change }, physical: true });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.equal(result.errors[0]!.kind, "range");
  }
});
