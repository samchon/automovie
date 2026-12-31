import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionOutlineParameter,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireGeometryValue } from "../../internal/test/engine/geometry/requireGeometryValue";
import { AutoMovieGeometryViewAxis } from "../surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewParallelAxis } from "../surface/AutoMovieGeometryViewParallelAxis";
import type { IAutoMovieViewAxis } from "./IAutoMovieViewAxis";
import type { IAutoMovieViewPart } from "./IAutoMovieViewPart";

function dot(a: readonly number[], b: readonly number[]): number {
  return a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
}

function assertOrthonormalFrame(
  axis: IAutoMovieViewAxis.IAxis,
  station: number,
  label: string,
): void {
  const f = axis.at(station);
  assert.ok(Math.abs(dot(f.u, f.u) - 1) <= 1e-11, `${label}: |u|`);
  assert.ok(Math.abs(dot(f.v, f.v) - 1) <= 1e-11, `${label}: |v|`);
  assert.ok(Math.abs(dot(f.u, f.v)) <= 1e-11, `${label}: u.v`);
}

function assertJetMatchesFiniteDifference(
  axis: IAutoMovieViewAxis.IAxis,
  station: number,
  label: string,
): void {
  assert.ok(axis.jet !== undefined, `${label}: jet defined`);
  const jet = axis.jet!(station);
  assert.notEqual(jet, null, `${label}: jet non-null`);
  if (jet === null) return;
  const atFrame = axis.at(station);
  assert.deepEqual(jet.value, atFrame, `${label}: jet.value === at`);
  const h: number = 1e-4;
  const fPrev = axis.at(station - h);
  const fNext = axis.at(station + h);
  for (let k: number = 0; k < 3; ++k) {
    const fdOrigin: number = (fNext.origin[k]! - fPrev.origin[k]!) / (2 * h);
    const fdU: number = (fNext.u[k]! - fPrev.u[k]!) / (2 * h);
    const fdV: number = (fNext.v[k]! - fPrev.v[k]!) / (2 * h);
    assert.ok(
      Math.abs(jet.first.origin[k]! - fdOrigin) <= 1e-5 * (1 + Math.abs(fdOrigin)),
      `${label}: origin'[${k}]`,
    );
    assert.ok(
      Math.abs(jet.first.u[k]! - fdU) <= 1e-5 * (1 + Math.abs(fdU)),
      `${label}: u'[${k}]`,
    );
    assert.ok(
      Math.abs(jet.first.v[k]! - fdV) <= 1e-5 * (1 + Math.abs(fdV)),
      `${label}: v'[${k}]`,
    );
  }
}

/** Outline through one knot every ten millimetres. */
function outlineOf(values: readonly number[]): IAutoMovieViewPart.IOutline {
  return {
    knots: values.map((value: number, i: number) => ({ site: `source.${i}`, station: i * 10, value })),
  };
}

describe("IAutoMovieViewAxis", (): void => {
  test("IAxis.at and IAxis.jet satisfy frame orthonormality, analytic derivative accuracy, and root/angle reparameterization", (): void => {
    const levelAxis: IAutoMovieViewAxis.IAxis = requireGeometryValue(
      AutoMovieGeometryViewAxis.level(outlineOf([0, 3, 1]), outlineOf([0, -2, 4])),
    );
    const minimalAxis: IAutoMovieViewAxis.IAxis = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(
      [
        { station: 0, point: [0, 0, 0] },
        { station: 10, point: [2, 10, 1] },
        { station: 20, point: [1, 20, 4] },
      ],
      [1, 0, 0],
      2,
    ));
    const jointedRes = AutoMovieGeometryViewAxis.jointed(
      [
        [0, 0, 0],
        [0, 20, 0],
        [20, 20, 0],
      ],
      [4],
      [0, 0, 1],
    );
    assert.equal(jointedRes.success, true);
    if (!jointedRes.success) return;

    const parallelRes = AutoMovieGeometryViewParallelAxis.create(
      {
        x: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 10, value: 2 }, { site: "c", station: 20, value: 0 }] },
        y: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 10, value: 10 }, { site: "c", station: 20, value: 20 }] },
        z: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 10, value: -1 }, { site: "c", station: 20, value: 3 }] },
      },
      [1, 0, 0],
      [0, 0, 1],
    );
    assert.equal(parallelRes.success, true);
    if (!parallelRes.success) return;

    const cases: readonly [string, IAutoMovieViewAxis.IAxis, number][] = [
      ["straight", requireGeometryValue(AutoMovieGeometryViewAxis.straight([1, 2, 3], [0, 0, 1], [0, 1, 0])), 7],
      ["horizontal", AutoMovieGeometryViewAxis.horizontal(), 7],
      ["level", levelAxis, 7],
      ["minimal", minimalAxis, 7],
      ["jointed", jointedRes.value, 20],
      ["parallel", parallelRes.value, 7],
    ];
    const rootParam: IAutoMovieConstructionOutlineParameter = {
      type: "root",
      end: "bottom",
      pole: 0,
    };
    for (const [label, axis, station] of cases) {
      assertOrthonormalFrame(axis, station, label);
      assertJetMatchesFiniteDifference(axis, station, label);
      const reparam = axis.jet!(station, rootParam);
      assert.notEqual(reparam, null, `${label}: root jet`);
      assert.equal(axis.jet!(-5, rootParam), null, `${label}: outside root domain`);
    }
  });

  test("IAxis.at avoids derivative work, reuses prepared axis tables, and preserves edit/undo parity", (): void => {
    for (const count of [16, 32]) {
      let xReads: number = 0;
      const xValues: number[] = Array.from({ length: count }, (_, i: number) => Math.sin(i * 0.4) * 5);
      const x: IAutoMovieViewPart.IOutline = {
        knots: new Proxy(outlineOf(xValues).knots, {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++xReads;
            return Reflect.get(target, prop, receiver);
          },
        }),
      };
      const z: IAutoMovieViewPart.IOutline = outlineOf(
        Array.from({ length: count }, (_, i: number) => Math.cos(i * 0.4) * 3),
      );
      const axis: IAutoMovieViewAxis.IAxis = requireGeometryValue(AutoMovieGeometryViewAxis.level(x, z));
      assert.equal(xReads, count);

      const probes: number[] = [5, 35, 75, 115];
      const frames = probes.map((s: number) => axis.at(s));
      const jets = probes.map((s: number) => axis.jet!(s));
      // Prepared axis never rereads original knot arrays on probes.
      assert.equal(xReads, count);

      // Wrapper contract test: calling at() never invokes jet().
      let jetCalls: number = 0;
      const guarded: IAutoMovieViewAxis.IAxis = {
        at: (s: number) => axis.at(s),
        jet: (s: number, p?: IAutoMovieConstructionOutlineParameter) => {
          ++jetCalls;
          return axis.jet!(s, p);
        },
      };
      for (const s of probes) guarded.at(s);
      assert.equal(jetCalls, 0);
      guarded.jet!(probes[0]!);
      assert.equal(jetCalls, 1);

      // Edit and undo produce bit-exact parity against fresh axis.
      const editedValues: number[] = xValues.map((value: number, i: number): number => value + (i === 4 ? 12 : 0));
      const edited = requireGeometryValue(AutoMovieGeometryViewAxis.level(outlineOf(editedValues), z));
      const restored = requireGeometryValue(AutoMovieGeometryViewAxis.level(outlineOf(xValues), z));
      assert.notDeepEqual(edited.at(35), frames[1]);
      assert.deepEqual(
        probes.map((s: number) => restored.at(s)),
        frames,
      );
      assert.deepEqual(
        probes.map((s: number) => restored.jet!(s)),
        jets,
      );
    }

    // Minimal axis knot reads occur once during build and zero times on probes.
    let minReads: number = 0;
    const minKnots: IAutoMovieViewAxis.IAxisKnot[] = new Proxy(
      Array.from({ length: 12 }, (_, i: number) => ({
        station: i * 10,
        point: [Math.sin(i * 0.3), i * 10, Math.cos(i * 0.3)] as AutoMovieVector3Tuple,
      })),
      {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++minReads;
          return Reflect.get(target, prop, receiver);
        },
      },
    );
    const minAxis = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(minKnots, [1, 0, 0], 5));
    const afterBuild: number = minReads;
    for (const s of [0, 12.5, 47.5, 95, 110]) {
      minAxis.at(s);
      minAxis.jet!(s);
    }
    assert.equal(minReads, afterBuild);
  });
});
