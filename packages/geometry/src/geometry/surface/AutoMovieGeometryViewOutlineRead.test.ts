import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewOutline } from "./AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewOutlineRead } from "./AutoMovieGeometryViewOutlineRead";
import { AutoMovieGeometryViewParallelAxis } from "./AutoMovieGeometryViewParallelAxis";

describe("AutoMovieGeometryViewOutlineRead & AutoMovieGeometryViewParallelAxis", (): void => {
  test("verifies OutlineRead.{value,at} and ParallelAxis.{create,from} across scales and refusals", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const outlineRes = AutoMovieGeometryViewOutline.create({
        knots: [
          { site: "a", station: 0, value: 2 * scale },
          { site: "b", station: 10 * scale, value: 12 * scale },
        ],
      });
      assert.equal(outlineRes.success, true);
      if (!outlineRes.success) continue;

      const valRes = AutoMovieGeometryViewOutlineRead.value(outlineRes.value, 5 * scale);
      assert.equal(valRes.success, true);
      if (valRes.success) assert.ok(Math.abs(valRes.value - 7 * scale) <= 1e-9 * scale);

      const atRes = AutoMovieGeometryViewOutlineRead.at(outlineRes.value, 5 * scale);
      assert.equal(atRes.success, true);
      if (atRes.success) {
        assert.ok(Math.abs(atRes.value.value - 7 * scale) <= 1e-9 * scale);
        assert.equal(atRes.value.stationJetStatus, "regular");
        assert.ok(atRes.value.stationJet !== null && Math.abs(atRes.value.stationJet[0] - 1) <= 1e-9);
      }

      const lin = (a: number, b: number) => ({
        knots: [
          { site: "s0", station: 0, value: a },
          { site: "s1", station: 10 * scale, value: b },
        ],
      });
      const par = AutoMovieGeometryViewParallelAxis.create(
        { x: lin(0, scale), y: lin(0, 10 * scale), z: lin(0, -scale) },
        [1, 0, 0],
        [0, 0, 1],
      );
      assert.equal(par.success, true);
      if (par.success) {
        const f = par.value.at(5 * scale);
        assert.ok(Math.abs(f.origin[0] - 0.5 * scale) <= 1e-9 * scale);
        assert.ok(Math.abs(f.origin[1] - 5 * scale) <= 1e-9 * scale);
        const j = par.value.jet?.(5 * scale) ?? null;
        assert.ok(j !== null);
      }

      const fromMetres = AutoMovieGeometryViewParallelAxis.from({
        type: "parallel",
        origin: {
          x: { knots: [{ site: "s0", station: 0, value: 0 }, { site: "s1", station: scale, value: 0.1 * scale }] },
          y: { knots: [{ site: "s0", station: 0, value: 0 }, { site: "s1", station: scale, value: scale }] },
          z: { knots: [{ site: "s0", station: 0, value: 0 }, { site: "s1", station: scale, value: 0 }] },
        },
        u: { x: 1, y: 0, z: 0 },
        v: { x: 0, y: 0, z: 1 },
      });
      assert.equal(fromMetres.success, true);
      if (fromMetres.success) {
        const fMm = fromMetres.value.at(500 * scale);
        assert.ok(Math.abs(fMm.origin[0] - 50 * scale) <= 1e-6 * scale);
        assert.ok(AutoMovieGeometryViewParallelAxis.source(fromMetres.value) !== null);
      }
    }

    // Refusals: NaN station on OutlineRead, non-unit / NaN directions on ParallelAxis
    const unitOut = AutoMovieGeometryViewOutline.create({
      knots: [{ site: "a", station: 0, value: 1 }, { site: "b", station: 10, value: 2 }],
    });
    assert.equal(unitOut.success, true);
    if (unitOut.success) {
      assert.equal(AutoMovieGeometryViewOutlineRead.value(unitOut.value, Number.NaN).success, false);
      assert.equal(AutoMovieGeometryViewOutlineRead.at(unitOut.value, Number.NaN).success, false);
    }
    const lin1 = { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 10, value: 10 }] };
    assert.equal(
      AutoMovieGeometryViewParallelAxis.create({ x: lin1, y: lin1, z: lin1 }, [2, 0, 0], [0, 0, 1]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewParallelAxis.create({ x: lin1, y: lin1, z: lin1 }, [Number.NaN, 0, 0], [0, 0, 1]).success,
      false,
    );
  });
});
