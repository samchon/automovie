import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewOutline } from "./AutoMovieGeometryViewOutline";
import { AutoMovieGeometryViewOutlineRead } from "./AutoMovieGeometryViewOutlineRead";
import { AutoMovieGeometryViewParallelAxis } from "./AutoMovieGeometryViewParallelAxis";

describe("AutoMovieGeometryViewOutlineRead & AutoMovieGeometryViewParallelAxis", (): void => {
  test.each([16, 32])("natural and Hermite reads reuse the same %i prepared knots", (count) => {
    for (const hermite of [false, true]) {
      let reads = 0;
      for (const slope of [1, 2, 1]) {
        const knots = Array.from({ length: count }, (_, i) => ({
          site: String(i), station: i,
          get value() { ++reads; return slope * i; },
          ...(hermite && { jet: { first: slope * (count - 1), second: 0 } }),
        }));
        reads = 0;
        const result = AutoMovieGeometryViewOutline.create({ knots });
        assert.ok(result.success);
        assert.equal(Boolean(result.value.hermite), hermite);
        assert.equal(reads, count);
        for (const station of [2.5, 4.5, 2.5]) {
          const read = AutoMovieGeometryViewOutlineRead.at(result.value, station);
          assert.ok(read.success);
          assert.ok(Math.abs(read.value.value - slope * station) < 1e-12);
          assert.ok(Math.abs(read.value.stationJet![0] - slope) < 1e-12);
        }
        assert.equal(reads, count);
      }
    }
  });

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

    // Refusals: a direction on ParallelAxis that is no unit vector, and two that are not square
    const lin1 = { knots: [{ site: "a", station: 0, value: 0 }, { site: "b", station: 10, value: 10 }] };
    assert.equal(
      AutoMovieGeometryViewParallelAxis.create({ x: lin1, y: lin1, z: lin1 }, [2, 0, 0], [0, 0, 1]).success,
      false,
    );
    assert.equal(
      AutoMovieGeometryViewParallelAxis.create({ x: lin1, y: lin1, z: lin1 }, [0, 0, 1], [0, 0, 1]).success,
      false,
    );
  });

  test("value skips derivative work, at locates one O(log N) span, poles stay qualified, and edit/undo matches parity", (): void => {
    for (const count of [32, 64]) {
      const knots = Array.from({ length: count }, (_, i: number) => ({
        site: `k${i}`,
        station: i * 5,
        value: i === 0 ? 0 : 3 + Math.sin(i * 0.4),
      }));
      const created = AutoMovieGeometryViewOutline.create({ knots }, { bottom: 0 });
      assert.equal(created.success, true);
      if (!created.success) continue;

      let xsReads: number = 0;
      const monitored = {
        ...created.value,
        spline: {
          ...created.value.spline,
          xs: new Proxy(created.value.spline.xs, {
            get(target, prop, receiver) {
              if (typeof prop === "string" && /^\d+$/.test(prop)) ++xsReads;
              return Reflect.get(target, prop, receiver);
            },
          }),
        },
      };

      const station: number = 72.5;
      const valRes = AutoMovieGeometryViewOutlineRead.value(monitored, station);
      const valueReads: number = xsReads;
      xsReads = 0;
      const atRes = AutoMovieGeometryViewOutlineRead.at(monitored, station);
      const atReads: number = xsReads;
      assert.equal(valRes.success, true);
      assert.equal(atRes.success, true);
      if (valRes.success && atRes.success) {
        assert.equal(valRes.value, atRes.value.value);
        assert.equal(atRes.value.stationJetStatus, "regular");
      }
      // Single O(log N) span lookup for both value() and at().
      assert.ok(valueReads <= Math.ceil(Math.log2(count)) + 8);
      assert.ok(atReads <= Math.ceil(Math.log2(count)) + 8);

      // Pole reading omits singular physical station derivatives cleanly while value() returns exact 0.
      const poleVal = AutoMovieGeometryViewOutlineRead.value(created.value, 0);
      const poleAt = AutoMovieGeometryViewOutlineRead.at(created.value, 0);
      assert.equal(poleVal.success, true);
      assert.equal(poleAt.success, true);
      if (poleVal.success && poleAt.success) {
        assert.equal(poleVal.value, 0);
        assert.equal(poleAt.value.value, 0);
        assert.equal(poleAt.value.location, "pole");
        assert.equal(poleAt.value.stationJet, null);
        assert.equal(poleAt.value.stationJetStatus, "singular-pole");
      }

      // Out-of-domain station returns structured failure.
      assert.equal(AutoMovieGeometryViewOutlineRead.value(created.value, -10).success, false);
      assert.equal(AutoMovieGeometryViewOutlineRead.at(created.value, -10).success, false);

      // Edit-then-undo parity against fresh outline.
      const editedKnots = knots.map((k, i: number) =>
        i === 14 ? { ...k, value: k.value + 4 } : k,
      );
      const edited = AutoMovieGeometryViewOutline.create({ knots: editedKnots }, { bottom: 0 });
      const restored = AutoMovieGeometryViewOutline.create({ knots }, { bottom: 0 });
      assert.equal(edited.success, true);
      assert.equal(restored.success, true);
      if (edited.success && restored.success) {
        assert.notDeepEqual(
          AutoMovieGeometryViewOutlineRead.value(edited.value, station),
          valRes,
        );
        assert.deepEqual(
          AutoMovieGeometryViewOutlineRead.value(restored.value, station),
          valRes,
        );
        assert.deepEqual(
          AutoMovieGeometryViewOutlineRead.at(restored.value, station),
          atRes,
        );
      }
    }
  });
});
