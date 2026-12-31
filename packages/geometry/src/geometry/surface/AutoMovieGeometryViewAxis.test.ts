import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { readGeometryRefusal } from "../../internal/test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../internal/test/engine/geometry/requireGeometryValue";
import { AutoMovieGeometryConstructionRelativeTolerance } from "../construction/AutoMovieGeometryConstructionRelativeTolerance";
import type { IAutoMovieViewAxis } from "../loft/IAutoMovieViewAxis";
import type { IAutoMovieViewPart } from "../loft/IAutoMovieViewPart";
import { AutoMovieGeometryAxisDirection } from "../primitive/AutoMovieGeometryAxisDirection";
import { AutoMovieGeometryViewAxis } from "./AutoMovieGeometryViewAxis";

/** Admitted straight axis along `+X` from an origin. */
function straightFrom(origin: AutoMovieVector3Tuple): IAutoMovieViewAxis.IAxis {
  return requireGeometryValue(AutoMovieGeometryViewAxis.straight(origin, [0, 0, 1], [0, 1, 0]));
}

describe("AutoMovieGeometryViewAxis", (): void => {
  test("a prepared straight frame keeps its basis, origin and normal together", () => {
    const origin: [number, number, number] = [1, 2, 3];
    const u: [number, number, number] = [0, 0, 1];
    const v: [number, number, number] = [0, 1, 0];
    const axis = requireGeometryValue(AutoMovieGeometryViewAxis.straight(origin, u, v));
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
      const straight = straightFrom(origin);
      const sf = straight.at(5 * scale);
      assert.deepEqual(AutoMovieGeometryViewAxis.normal(sf), [1, 0, 0]);
      assert.ok(Math.abs(sf.origin[0] - 6 * scale) <= 1e-11 * scale);
      assert.ok(straight.jet !== undefined && straight.jet(5 * scale) !== null);

      const level = requireGeometryValue(AutoMovieGeometryViewAxis.level(
        {
          knots: [
            { site: "x.low", station: 0, value: 0 },
            { site: "x.high", station: 10 * scale, value: 2 * scale },
          ],
        },
        {
          knots: [
            { site: "z.low", station: 0, value: 0 },
            { site: "z.high", station: 10 * scale, value: -scale },
          ],
        },
      ));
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
      assert.ok(runRes.success);
      assert.equal(runRes.value.length, 2);
      assert.ok(runRes.value[0]!.to > 0 && runRes.value[1]!.end > runRes.value[0]!.end);

      const jointed = requireGeometryValue(AutoMovieGeometryViewAxis.jointed(centres, halves, [0, 0, 1]));
      assert.deepEqual(jointed.at(0).origin, [0, 0, 0]);
      // The turn is alike from both ends, so its middle lies on the corner's
      // bisector x + y = 20, as an exact symmetry of the declared path.
      const middle = jointed.at(runRes.value[0]!.end + halves[0]!).origin;
      assert.ok(middle[0] > 0 && middle[1] < 20 * scale);
      assert.ok(Math.abs(middle[0] + middle[1] - 20 * scale) <= 1e-11 * scale);
      assert.ok(jointed.jet !== undefined && jointed.jet(20 * scale) !== null);

      const minAxis = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(
        [
          { station: 0, point: [0, 0, 0] },
          { station: 10 * scale, point: [2 * scale, 10 * scale, 0] },
          { station: 20 * scale, point: [0, 20 * scale, 2 * scale] },
        ],
        [1, 0, 0],
        2 * scale,
      ));
      const mf = minAxis.at(10 * scale);
      assert.ok(Math.abs(mf.origin[0] - 2 * scale) <= 1e-9 * scale);
      assert.ok(minAxis.jet !== undefined && minAxis.jet(10 * scale) !== null);
    }

    // Refusals: parallel up, too few centres, negative half, a step of zero
    assert.equal(
      AutoMovieGeometryViewAxis.jointed([[0, 0, 0], [0, 10, 0]], [], [0, 1, 0]).success,
      false,
    );
    assert.equal(AutoMovieGeometryViewAxis.runs([[0, 0, 0]], []).success, false);
    assert.equal(
      AutoMovieGeometryViewAxis.runs([[0, 0, 0], [0, 10, 0], [10, 10, 0]], [-1]).success,
      false,
    );
    assert.equal(
      readGeometryRefusal(AutoMovieGeometryViewAxis.minimal(
        [
          { station: 0, point: [0, 0, 0] },
          { station: 10, point: [0, 10, 0] },
        ],
        [1, 0, 0],
        0,
      )),
      "curved axis step must be positive",
    );
    // Independent faults of one curved axis are reported together.
    assert.equal(
      readGeometryRefusal(AutoMovieGeometryViewAxis.minimal(
        [
          { station: 10, point: [0, 0, 0] },
          { station: 10, point: [0, 10, 0] },
        ],
        [0, 0, 0],
        0,
      )),
      [
        "curved axis step must be positive",
        "u is not a nonzero direction",
        "curved axis station 10 does not lie past 10",
      ].join("\n"),
    );
  });

  test("marks where a level origin turns back, where a curve has its knots and where a jointed path starts and ends a turn", (): void => {
    const level = requireGeometryValue(AutoMovieGeometryViewAxis.level(
      {
        knots: [0, 3, 1].map((value: number, i: number) => ({ site: `x.${i}`, station: 10 * i, value })),
      },
      {
        knots: [{ site: "z.low", station: 0, value: 0 }, { site: "z.high", station: 20, value: 4 }],
      },
    ));
    const marks: number[] = level.marks!(0, 20, 0.5);
    // The spline still rises at its middle knot, so its one crest lies past it.
    assert.equal(marks.length, 4);
    assert.deepEqual([marks[0], marks[1], marks[3]], [0, 10, 20]);
    assert.ok(marks[2]! > 10 && marks[2]! < 20);
    assert.ok(Math.abs(level.jet!(marks[2]!)!.first.origin[0]) <= 1e-12);
    // Between two marks the origin only rises or only falls.
    for (const [i, end] of marks.slice(1).entries()) {
      const start: number = marks[i]!;
      const xs: number[] = Array.from({ length: 17 }, (_, k: number): number =>
        level.at(start + ((end - start) * k) / 16).origin[0]);
      const way: number = Math.sign(xs[16]! - xs[0]!);
      assert.ok(xs.every((x: number, k: number): boolean => k === 0 || Math.sign(x - xs[k - 1]!) === way));
    }

    const curved = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(
      [
        { station: 0, point: [0, 0, 0] },
        { station: 10, point: [2, 10, 0] },
        { station: 25, point: [0, 25, 2] },
      ],
      [1, 0, 0],
      2,
    ));
    // The caller owns what it reads.
    curved.marks!(0, 25, 0.5).length = 0;
    assert.deepEqual(curved.marks!(0, 25, 0.5), [0, 10, 25]);

    // The corner at 20 mm does not turn, so only the one at 40 mm is marked.
    const jointed = requireGeometryValue(AutoMovieGeometryViewAxis.jointed(
      [[0, 0, 0], [0, 20, 0], [0, 40, 0], [20, 40, 0]],
      [1, 3],
      [0, 0, 1],
    ));
    const turn: number[] = jointed.marks!(0, 50, 0.5);
    assert.equal(turn.length, 2);
    const [start, end] = turn as [number, number];
    assert.ok(Math.abs(end - start - 2 * 3) <= 1e-12);
    const near = (actual: readonly number[], expected: readonly number[]): void =>
      actual.forEach((value: number, k: number): void => assert.ok(Math.abs(value - expected[k]!) <= 1e-12));
    near(jointed.at(start).origin, [0, start, 0]);
    near(jointed.jet!(start)!.first.origin, [0, 1, 0]);
    near(jointed.jet!(end)!.first.origin, [1, 0, 0]);
    const inside = jointed.jet!((start + end) / 2)!.first.origin;
    near(inside, [Math.SQRT1_2, Math.SQRT1_2, 0]);
  });

  test("divides the pieces of a twisting curve until its chart keeps the budget and leaves a flat one whole", (): void => {
    const transport = vi.spyOn(AutoMovieGeometryAxisDirection, "reflect");
    try {
      const twisting: IAutoMovieViewAxis.IAxisKnot[] = [
        { station: 0, point: [0, 0, 0] },
        { station: 1, point: [1, 1, 0] },
        { station: 2, point: [0, 2, 1] },
        { station: 3, point: [-1, 2, 2] },
      ];
      // One authored piece would reach over each whole span.
      const coarse = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(twisting, [1, 0, 0], 5));
      const pieces: number = transport.mock.calls.length / 3;
      const fine = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(twisting, [1, 0, 0], 0.001));
      const finePieces: number = transport.mock.calls.length / 3 - pieces;
      assert.ok(pieces > 3 && pieces < finePieces, `${pieces} of ${finePieces} pieces`);
      let largest: number = 0;
      for (let i: number = 0; i <= 60; ++i) {
        const [a, b] = [coarse.at(i / 20).u, fine.at(i / 20).u];
        const chord: number = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        largest = Math.max(largest, 2 * Math.asin(chord / 2));
      }
      // The whole transport may twist the chart by 0.05 degrees.
      assert.ok(largest > 0 && largest <= (0.05 * Math.PI) / 180, `${largest} rad`);

      // A curve in one plane has no twist to bound, so its pieces are its spans.
      transport.mockClear();
      requireGeometryValue(AutoMovieGeometryViewAxis.minimal(
        [
          { station: 0, point: [0, 0, 0] },
          { station: 10, point: [1, 10, 0] },
          { station: 20, point: [0, 20, 0] },
        ],
        [0, 0, 1],
        50,
      ));
      assert.equal(transport.mock.calls.length, 3 * 2);
    } finally {
      transport.mockRestore();
    }
  });

  test("reuses prepared level, minimal, jointed and straight axes across probes without rereading inputs and preserves edit/undo parity", (): void => {
    for (const count of [16, 32]) {
      let levelReads: number = 0;
      const xKnots: IAutoMovieViewPart.IKnot[] = Array.from({ length: count }, (_, i: number) => ({
        site: `x.${i}`,
        station: i * 10,
        value: Math.sin(i * 0.35) * 4,
      }));
      const z: IAutoMovieViewPart.IOutline = {
        knots: Array.from({ length: count }, (_, i: number) => ({
          site: `z.${i}`,
          station: i * 10,
          value: Math.cos(i * 0.35) * 3,
        })),
      };
      const observedX = new Proxy(xKnots, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++levelReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      const level = requireGeometryValue(AutoMovieGeometryViewAxis.level({ knots: observedX }, z));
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
      const editedLevel = requireGeometryValue(AutoMovieGeometryViewAxis.level({ knots: editedX }, z));
      const restoredLevel = requireGeometryValue(AutoMovieGeometryViewAxis.level({ knots: xKnots }, z));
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
      const minAxis = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(observedMin, [1, 0, 0], 5));
      const afterMinBuild: number = minReads;
      const minFrames = probes.map((s: number) => minAxis.at(s));
      const minJets = probes.map((s: number) => minAxis.jet!(s));
      assert.equal(minReads, afterMinBuild);
      const restoredMin = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(minKnots, [1, 0, 0], 5));
      assert.deepEqual(probes.map((s: number) => restoredMin.at(s)), minFrames);
      assert.deepEqual(probes.map((s: number) => restoredMin.jet!(s)), minJets);
      const transport = vi.spyOn(AutoMovieGeometryAxisDirection, "reflect");
      try {
        const fine = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(minKnots, [1, 0, 0], 0.625));
        // One chord reflects an axis and tangent and then reflects the axis again.
        // A piece this short on so gentle a curve twists far below its share of
        // the budget, so none is divided past the authored step.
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
      const st = straightFrom([s, 0, 0]);
      assert.deepEqual(st.at(2 * s), straightFrom([s, 0, 0]).at(2 * s));
      assert.deepEqual(AutoMovieGeometryViewAxis.normal(st.at(s)), [1, 0, 0]);
      const hz = AutoMovieGeometryViewAxis.horizontal();
      assert.deepEqual(hz.at(s).origin, [0, s, 0]);
      assert.deepEqual(hz.jet!(s)!.first.origin, [0, 1, 0]);
    }
  });
});
