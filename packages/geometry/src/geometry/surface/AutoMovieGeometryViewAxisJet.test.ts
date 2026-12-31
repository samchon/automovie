import type {
  IAutoMovieConstructionOutlineParameter,
  IAutoMovieConstructionParallelAxis,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewAxis } from "../loft/IAutoMovieViewAxis";
import { AutoMovieGeometryViewAxisJet } from "./AutoMovieGeometryViewAxisJet";
import { AutoMovieGeometryViewParallelAxis } from "./AutoMovieGeometryViewParallelAxis";

describe("AutoMovieGeometryViewAxisJet and AutoMovieGeometryViewParallelAxis.source", (): void => {
  test("builds fixed frame jets, reparameterizes by coordinate and copies parallel axis declarations across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const frame = {
        origin: [1 * scale, 2 * scale, -3 * scale] as [number, number, number],
        u: [0, 0, 1] as [number, number, number],
        v: [-1, 0, 0] as [number, number, number],
      };
      const jet = AutoMovieGeometryViewAxisJet.fixed(
        frame,
        [2 * scale, 0, -1 * scale],
        [0, 4 * scale, 0],
      );
      assert.deepEqual(jet.value, frame);
      assert.deepEqual(jet.first.u, [0, 0, 0]);
      assert.deepEqual(jet.second.v, [0, 0, 0]);

      // Undefined coordinate passes jet through unchanged.
      assert.equal(AutoMovieGeometryViewAxisJet.parameter(jet, undefined, 0.5), jet);

      // Root coordinate above bottom pole 0: ds/dq = 2*sqrt(s), d2s/dq2 = 2.
      const rootParam: IAutoMovieConstructionOutlineParameter = {
        type: "root",
        pole: 0,
        end: "bottom",
      };
      const s: number = 4 * scale;
      const dsdq: number = 2 * Math.sqrt(s);
      const reparam = AutoMovieGeometryViewAxisJet.parameter(jet, rootParam, s);
      assert.notEqual(reparam, null);
      if (reparam !== null) {
        assert.ok(Math.abs(reparam.first.origin[0] - 2 * scale * dsdq) <= 1e-10 * scale * dsdq);
        assert.ok(Math.abs(reparam.second.origin[0] - 2 * scale * 2) <= 1e-10 * scale);
      }

      // Station below bottom pole returns null.
      assert.equal(
        AutoMovieGeometryViewAxisJet.parameter(jet, rootParam, -1 * scale),
        null,
      );
    }

    // AutoMovieGeometryViewParallelAxis.source returns null when parallel is absent, and an isolated copy when present.
    const plainAxis: IAutoMovieViewAxis.IAxis = {
      at: () => ({ origin: [0, 0, 0], u: [1, 0, 0], v: [0, 0, 1] }),
      jet: () => null,
    };
    assert.equal(AutoMovieGeometryViewParallelAxis.source(plainAxis), null);

    const decl: IAutoMovieConstructionParallelAxis = {
      type: "parallel",
      origin: {
        x: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 1, value: 2 }] },
        y: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 1, value: 1 }] },
        z: { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 1, value: -1 }] },
      },
      u: { x: 1, y: 0, z: 0 },
      v: { x: 0, y: 0, z: 1 },
    };
    const copied = AutoMovieGeometryViewParallelAxis.source({
      ...plainAxis,
      parallel: decl,
    });
    assert.notEqual(copied, null);
    assert.notEqual(copied, decl);
    assert.deepEqual(copied, decl);
  });

  test("guards O(1) input reads, extreme scales, chain-rule overflow refusal, and edit/undo parity", (): void => {
    let firstReads: number = 0;
    const firstTuple = new Proxy([3, -4, 5] as [number, number, number], {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++firstReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    const frame = {
      origin: [1, 2, 3] as [number, number, number],
      u: [1, 0, 0] as [number, number, number],
      v: [0, 0, 1] as [number, number, number],
    };
    const built = AutoMovieGeometryViewAxisJet.fixed(frame, firstTuple, [0.5, 0, -0.5]);
    assert.equal(firstReads, 3);

    // Extreme finite scales stay exact under fixed().
    for (const scale of [1e-100, 1e100]) {
      const extreme = AutoMovieGeometryViewAxisJet.fixed(
        { origin: [scale, 0, 0], u: [1, 0, 0], v: [0, 0, 1] },
        [scale, -scale, 0],
        [0, scale, -scale],
      );
      assert.deepEqual(extreme.first.origin, [scale, -scale, 0]);
      assert.deepEqual(extreme.second.origin, [0, scale, -scale]);
      assert.equal(AutoMovieGeometryViewAxisJet.parameter(extreme, undefined, 1), extreme);
    }

    // Overflowing chain-rule product returns null instead of Infinity/NaN.
    const huge = AutoMovieGeometryViewAxisJet.fixed(
      frame,
      [1e305, 0, 0],
      [0, 0, 0],
    );
    const rootParam: IAutoMovieConstructionOutlineParameter = {
      type: "root",
      end: "bottom",
      pole: 0,
    };
    assert.equal(AutoMovieGeometryViewAxisJet.parameter(huge, rootParam, 1e10), null);

    // Angle coordinate chain rule + edit-then-undo parity.
    const angleParam: IAutoMovieConstructionOutlineParameter = {
      type: "angle",
      bottom: 0,
      top: 100,
    };
    const reparamA = AutoMovieGeometryViewAxisJet.parameter(built, angleParam, 50);
    const edited = AutoMovieGeometryViewAxisJet.fixed(frame, [9, -4, 5], [0.5, 0, -0.5]);
    const reparamEdit = AutoMovieGeometryViewAxisJet.parameter(edited, angleParam, 50);
    const restored = AutoMovieGeometryViewAxisJet.fixed(frame, [3, -4, 5], [0.5, 0, -0.5]);
    const reparamB = AutoMovieGeometryViewAxisJet.parameter(restored, angleParam, 50);
    assert.notEqual(reparamA, null);
    assert.notDeepEqual(reparamEdit, reparamA);
    assert.deepEqual(reparamB, reparamA);
  });
});
