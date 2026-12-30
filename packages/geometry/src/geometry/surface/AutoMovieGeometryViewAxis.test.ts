import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieGeometryConstructionRelativeTolerance } from "../construction/AutoMovieGeometryConstructionRelativeTolerance";
import { AutoMovieGeometryAxisDirection } from "../primitive/AutoMovieGeometryAxisDirection";
import { AutoMovieGeometryViewAxis } from "./AutoMovieGeometryViewAxis";

describe("AutoMovieGeometryViewAxis", (): void => {
  test("a prepared straight frame keeps its basis, origin and normal together", () => {
    const origin: [number, number, number] = [1, 2, 3];
    const u: [number, number, number] = [0, 0, 1];
    const v: [number, number, number] = [0, 1, 0];
    const axis = AutoMovieGeometryViewAxis.straight(origin, u, v);
    const before = axis.jet!(2);
    origin[0] = 8;
    u[2] = -1;
    v[1] = -1;
    assert.deepEqual(axis.at(2), { origin: [3, 2, 3], u: [0, 0, 1], v: [0, 1, 0] });
    assert.deepEqual(axis.jet!(2), before);
    assert.deepEqual(AutoMovieGeometryViewAxis.normal(axis.at(2)), [1, 0, 0]);
  });

  test("verifies straight, horizontal, level, jointed, runs, minimal and normal across scales, axes and refusals", (): void => {
    const horiz = AutoMovieGeometryViewAxis.horizontal();
    const hFrame = horiz.at(25);
    assert.deepEqual(hFrame.origin, [0, 25, 0]);
    assert.deepEqual(AutoMovieGeometryViewAxis.normal(hFrame), [0, 1, 0]);

    for (const scale of [0.1, 1, 10]) {
      const origin: AutoMovieVector3Tuple = [scale, 2 * scale, 3 * scale];
      const straight = AutoMovieGeometryViewAxis.straight(origin, [0, 0, 1], [0, 1, 0]);
      const sf = straight.at(5 * scale);
      assert.deepEqual(AutoMovieGeometryViewAxis.normal(sf), [1, 0, 0]);
      assert.ok(Math.abs(sf.origin[0] - 6 * scale) <= 1e-11 * scale);
      assert.ok(straight.jet !== undefined && straight.jet(5 * scale) !== null);

      const level = AutoMovieGeometryViewAxis.level(
        [
          { station: 0, value: 0 },
          { station: 10 * scale, value: 2 * scale },
        ],
        [
          { station: 0, value: 0 },
          { station: 10 * scale, value: -scale },
        ],
      );
      const lf = level.at(5 * scale);
      assert.ok(Math.abs(lf.origin[0] - scale) <= 1e-11 * scale);
      assert.ok(Math.abs(lf.origin[1] - 5 * scale) <= 1e-11 * scale);
      assert.ok(Math.abs(lf.origin[2] + 0.5 * scale) <= 1e-11 * scale);
      assert.ok(level.jet !== undefined && level.jet(5 * scale) !== null);

      const centres: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [0, 20 * scale, 0],
        [20 * scale, 20 * scale, 0],
      ];
      const halves: number[] = [3 * scale];
      const runRes = AutoMovieGeometryViewAxis.runs(centres, halves);
      assert.equal(runRes.success, true);
      if (runRes.success) {
        assert.equal(runRes.value.length, 2);
        assert.ok(runRes.value[0]!.to > 0 && runRes.value[1]!.end > runRes.value[0]!.end);
      }

      const jointRes = AutoMovieGeometryViewAxis.jointed(centres, halves, [0, 0, 1]);
      assert.equal(jointRes.success, true);
      if (jointRes.success) {
        const jf0 = jointRes.value.at(0);
        const jfMid = jointRes.value.at(20 * scale);
        assert.deepEqual(jf0.origin, [0, 0, 0]);
        assert.ok(Number.isFinite(jfMid.origin[0]) && Number.isFinite(jfMid.origin[1]));
        assert.ok(jointRes.value.jet !== undefined && jointRes.value.jet(20 * scale) !== null);
      }

      const minAxis = AutoMovieGeometryViewAxis.minimal(
        [
          { station: 0, point: [0, 0, 0] },
          { station: 10 * scale, point: [2 * scale, 10 * scale, 0] },
          { station: 20 * scale, point: [0, 20 * scale, 2 * scale] },
        ],
        [1, 0, 0],
        2 * scale,
      );
      const mf = minAxis.at(10 * scale);
      assert.ok(Math.abs(mf.origin[0] - 2 * scale) <= 1e-9 * scale);
      assert.ok(minAxis.jet !== undefined && minAxis.jet(10 * scale) !== null);
    }

    // Refusals: parallel up, too few centres, negative half, no step
    assert.equal(
      AutoMovieGeometryViewAxis.jointed([[0, 0, 0], [0, 10, 0]], [], [0, 1, 0]).success,
      false,
    );
    assert.equal(AutoMovieGeometryViewAxis.runs([[0, 0, 0]], []).success, false);
    assert.equal(
      AutoMovieGeometryViewAxis.runs([[0, 0, 0], [0, 10, 0], [10, 10, 0]], [-1]).success,
      false,
    );
    assert.throws(() =>
      AutoMovieGeometryViewAxis.minimal(
        [
          { station: 0, point: [0, 0, 0] },
          { station: 10, point: [0, 10, 0] },
        ],
        [1, 0, 0],
        0,
      ),
    );
  });

  test("reuses prepared level, minimal, jointed and straight axes across probes without rereading inputs and preserves edit/undo parity", (): void => {
    for (const count of [16, 32]) {
      let levelReads: number = 0;
      const xKnots = Array.from({ length: count }, (_, i: number) => ({
        station: i * 10,
        value: Math.sin(i * 0.35) * 4,
      }));
      const zKnots = Array.from({ length: count }, (_, i: number) => ({
        station: i * 10,
        value: Math.cos(i * 0.35) * 3,
      }));
      const observedX = new Proxy(xKnots, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++levelReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const level = AutoMovieGeometryViewAxis.level(observedX, zKnots);
      assert.equal(levelReads, count);

      const probes: number[] = [5, 25, 65, 115];
      const levelFrames = probes.map((s: number) => level.at(s));
      const levelJets = probes.map((s: number) => level.jet!(s));
      assert.equal(levelReads, count);
      for (let i: number = 0; i < probes.length; ++i)
        assert.deepEqual(levelJets[i]!.value, levelFrames[i]);

      // Edit and undo level axis matches fresh parity bit-for-bit.
      const editedX = xKnots.map((k, i: number) =>
        i === 3 ? { ...k, value: k.value + 9 } : k,
      );
      const editedLevel = AutoMovieGeometryViewAxis.level(editedX, zKnots);
      const restoredLevel = AutoMovieGeometryViewAxis.level(xKnots, zKnots);
      assert.notDeepEqual(editedLevel.at(25), levelFrames[1]);
      assert.deepEqual(probes.map((s: number) => restoredLevel.at(s)), levelFrames);
      assert.deepEqual(probes.map((s: number) => restoredLevel.jet!(s)), levelJets);

      // Minimal axis builds its spline and transport nodes once, then reuses across probes.
      let minReads: number = 0;
      const minKnots = Array.from({ length: count }, (_, i: number) => ({
        station: i * 10,
        point: [Math.sin(i * 0.25) * 3, i * 10, Math.cos(i * 0.25) * 2] as AutoMovieVector3Tuple,
      }));
      const observedMin = new Proxy(minKnots, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++minReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const minAxis = AutoMovieGeometryViewAxis.minimal(observedMin, [1, 0, 0], 5);
      const afterMinBuild: number = minReads;
      const minFrames = probes.map((s: number) => minAxis.at(s));
      const minJets = probes.map((s: number) => minAxis.jet!(s));
      assert.equal(minReads, afterMinBuild);
      const restoredMin = AutoMovieGeometryViewAxis.minimal(minKnots, [1, 0, 0], 5);
      assert.deepEqual(probes.map((s: number) => restoredMin.at(s)), minFrames);
      assert.deepEqual(probes.map((s: number) => restoredMin.jet!(s)), minJets);
      const transport = vi.spyOn(AutoMovieGeometryAxisDirection, "reflect");
      try {
        const fine = AutoMovieGeometryViewAxis.minimal(minKnots, [1, 0, 0], 0.625);
        // One chord reflects an axis and tangent and then reflects the axis again.
        const built = 3 * (count - 1) * 16;
        assert.equal(transport.mock.calls.length, built);
        let largest = 0;
        for (const [i, station] of probes.entries()) {
          const a = minFrames[i]!.u;
          const b = fine.at(station).u;
          const chord = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
          largest = Math.max(largest, 2 * Math.asin(chord / 2));
          assert.deepEqual(fine.jet!(station)!.value.u, b);
        }
        // The chord is the relative displacement of a point at unit radius.
        assert.ok(largest > 0 && largest < AutoMovieGeometryConstructionRelativeTolerance);
        assert.equal(transport.mock.calls.length, built);
      } finally {
        transport.mockRestore();
      }
    }

    // Jointed and runs read centres once during preparation and zero times on repeated probes.
    let centreReads: number = 0;
    const centres: AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [0, 40, 0],
      [40, 40, 0],
      [40, 40, 40],
    ];
    const halves: number[] = [5, 5];
    const observedCentres = new Proxy(centres, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++centreReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const jointRes = AutoMovieGeometryViewAxis.jointed(observedCentres, halves, [0, 0, 1]);
    for (const bends of [halves, [4, 6], halves]) {
      centreReads = 0;
      const runs = AutoMovieGeometryViewAxis.runs(observedCentres, bends);
      assert.equal(centreReads, 2 * (centres.length - 1));
      assert.ok(runs.success);
      const path = AutoMovieGeometryViewAxis.jointed(centres, bends, [0, 0, 1]);
      assert.ok(path.success);
      for (const [i, run] of runs.value.entries())
        for (const [at, length] of [[run.start, run.from], [run.end, run.to]] as const) {
          const p = path.value.at(at).origin;
          for (const k of [0, 1, 2] as const) {
            const a = centres[i]![k], b = centres[i + 1]![k];
            assert.ok(Math.abs(p[k] - (a + (b - a) * length / 40)) <= 1e-12);
          }
        }
    }
    assert.equal(jointRes.success, true);
    if (jointRes.success) {
      const afterJointBuild: number = centreReads;
      const f0 = jointRes.value.at(10);
      const f1 = jointRes.value.at(40);
      const j1 = jointRes.value.jet!(40);
      assert.equal(centreReads, afterJointBuild);
      const freshJoint = AutoMovieGeometryViewAxis.jointed(centres, halves, [0, 0, 1]);
      assert.equal(freshJoint.success, true);
      if (freshJoint.success) {
        assert.deepEqual(freshJoint.value.at(10), f0);
        assert.deepEqual(freshJoint.value.at(40), f1);
        assert.deepEqual(freshJoint.value.jet!(40), j1);
      }
    }

    // Straight, horizontal and normal work across extreme scales with O(1) work and edit/undo parity.
    for (const s of [1e-6, 1e6]) {
      const st = AutoMovieGeometryViewAxis.straight([s, 0, 0], [0, 0, 1], [0, 1, 0]);
      assert.deepEqual(st.at(2 * s), AutoMovieGeometryViewAxis.straight([s, 0, 0], [0, 0, 1], [0, 1, 0]).at(2 * s));
      assert.deepEqual(AutoMovieGeometryViewAxis.normal(st.at(s)), [1, 0, 0]);
      const hz = AutoMovieGeometryViewAxis.horizontal();
      assert.deepEqual(hz.at(s).origin, [0, s, 0]);
      assert.deepEqual(hz.jet!(s)!.first.origin, [0, 1, 0]);
    }
  });
});
