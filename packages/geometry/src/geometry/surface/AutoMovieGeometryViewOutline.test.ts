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

    // Refusals: < 2 knots, NaN scale, NaN/outside domain in supportStations & distanceStations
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
        AutoMovieGeometryViewOutline.supportStations(valid.value, Number.NaN, 1, [0, 10]).success,
        false,
      );
      assert.equal(
        AutoMovieGeometryViewOutline.supportStations(valid.value, 0, 1, [-1, 10]).success,
        false,
      );
      assert.equal(
        AutoMovieGeometryViewOutline.distanceStations(valid.value, Number.NaN, 0, [0, 10]).success,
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
        Number.NaN,
        1,
      ),
    );
  });
});
