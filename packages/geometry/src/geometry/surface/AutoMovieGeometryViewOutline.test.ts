import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewPart } from "../loft/IAutoMovieViewPart";
import { AutoMovieGeometryViewOutline } from "./AutoMovieGeometryViewOutline";

describe("AutoMovieGeometryViewOutline", (): void => {
  test("verifies create, criticalStations, supportStations, distanceStations and scale across scales and refusals", (): void => {
    for (const scale of [0.1, 1, 10]) {
      const raw: IAutoMovieViewPart.IOutline = {
        knots: [
          { site: "a", station: 0, value: 10 * scale },
          { site: "b", station: 8 * scale, value: 20 * scale },
          { site: "c", station: 20 * scale, value: 10 * scale },
        ],
      };

      const created = AutoMovieGeometryViewOutline.create(raw);
      assert.equal(created.success, true);
      if (!created.success) continue;

      const crits = AutoMovieGeometryViewOutline.criticalStations(created.value);
      assert.ok(crits.some((s: number): boolean => s > 8 * scale && s < 20 * scale));

      const sup = AutoMovieGeometryViewOutline.supportStations(
        created.value,
        0,
        1,
        [0, 20 * scale],
      );
      assert.equal(sup.success, true);
      if (sup.success) assert.ok(sup.value.length >= 3);

      const dist = AutoMovieGeometryViewOutline.distanceStations(
        created.value,
        10 * scale,
        30 * scale,
        [0, 20 * scale],
      );
      assert.equal(dist.success, true);
      if (dist.success)
        assert.ok(dist.value.some((s: number): boolean => s > 0 && s < 20 * scale));

      const scaled = AutoMovieGeometryViewOutline.scale(raw, 2, 0.5);
      assert.equal(scaled.knots[1]!.station, 16 * scale);
      assert.equal(scaled.knots[1]!.value, 10 * scale);
    }

    // Refusals: < 2 knots, no scale, a range past the domain in supportStations & distanceStations
    assert.equal(
      AutoMovieGeometryViewOutline.create({ knots: [{ site: "only", station: 0, value: 1 }] }).success,
      false,
    );
    const valid = AutoMovieGeometryViewOutline.create({
      knots: [
        { site: "a", station: 0, value: 1 },
        { site: "b", station: 10, value: 2 },
      ],
    });
    assert.equal(valid.success, true);
    if (valid.success) {
      assert.equal(
        AutoMovieGeometryViewOutline.supportStations(valid.value, 0, 1, [-1, 10]).success,
        false,
      );
      assert.equal(
        AutoMovieGeometryViewOutline.distanceStations(valid.value, 5, 0, [0, 11]).success,
        false,
      );
    }
    assert.throws(() =>
      AutoMovieGeometryViewOutline.scale(
        {
          knots: [
            { site: "a", station: 0, value: 1 },
            { site: "b", station: 10, value: 2 },
          ],
        },
        0,
        1,
      ),
    );
  });

  test("prunes subdomain queries in O(log N + K), reads knots once on create, and preserves edit/undo parity", (): void => {
    for (const count of [32, 64]) {
      const knots = Array.from({ length: count }, (_, i: number) => ({
        site: `k${i}`,
        station: i * 10,
        value: 20 + 5 * Math.sin(i * 0.6),
      }));
      let createReads: number = 0;
      const observedRaw: IAutoMovieViewPart.IOutline = {
        knots: new Proxy(knots, {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++createReads;
            return Reflect.get(target, prop, receiver);
          },
        }),
      };
      const created = AutoMovieGeometryViewOutline.create(observedRaw);
      assert.equal(created.success, true);
      if (!created.success) continue;
      assert.equal(createReads, count);

      // Subdomain queries over one narrow interior span read O(log N) knots/xs, not all N.
      let knotReads: number = 0;
      let xsReads: number = 0;
      const monitored = {
        ...created.value,
        knots: new Proxy(created.value.knots, {
          get(target, prop, receiver) {
            if (typeof prop === "string" && /^\d+$/.test(prop)) ++knotReads;
            return Reflect.get(target, prop, receiver);
          },
        }),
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
      const subDomain: readonly [number, number] = [102, 108];
      const sup = AutoMovieGeometryViewOutline.supportStations(monitored, 0, 1, subDomain);
      assert.equal(sup.success, true);
      assert.ok(knotReads <= Math.ceil(Math.log2(count)) + 4);
      assert.ok(xsReads <= Math.ceil(Math.log2(count)) + 8);

      knotReads = 0;
      xsReads = 0;
      const dist = AutoMovieGeometryViewOutline.distanceStations(monitored, 105, 25, subDomain);
      assert.equal(dist.success, true);
      assert.ok(knotReads <= Math.ceil(Math.log2(count)) + 4);
      assert.ok(xsReads <= Math.ceil(Math.log2(count)) + 8);

      const crits = AutoMovieGeometryViewOutline.criticalStations(created.value);
      assert.ok(crits.length > 0);

      // Edit-then-undo parity across create, criticalStations, supportStations, distanceStations, and scale.
      const editedKnots = knots.map((k, i: number) =>
        i === 10 ? { ...k, value: k.value + 15 } : k,
      );
      const edited = AutoMovieGeometryViewOutline.create({ knots: editedKnots });
      const restored = AutoMovieGeometryViewOutline.create({ knots });
      assert.equal(edited.success, true);
      assert.equal(restored.success, true);
      if (edited.success && restored.success) {
        assert.notDeepEqual(
          AutoMovieGeometryViewOutline.criticalStations(edited.value),
          crits,
        );
        assert.deepEqual(
          AutoMovieGeometryViewOutline.criticalStations(restored.value),
          crits,
        );
        assert.deepEqual(
          AutoMovieGeometryViewOutline.supportStations(restored.value, 0, 1, subDomain),
          sup,
        );
        assert.deepEqual(
          AutoMovieGeometryViewOutline.distanceStations(restored.value, 105, 25, subDomain),
          dist,
        );
      }

      // scale() leaves original outline untouched and matches edit/undo roundtrip.
      const scaled = AutoMovieGeometryViewOutline.scale({ knots }, 2, 0.5);
      const unscaled = AutoMovieGeometryViewOutline.scale(scaled, 0.5, 2);
      assert.deepEqual(unscaled.knots, knots);
    }
  });
});
