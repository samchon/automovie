import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionFolding } from "../../services/AutoMovieKinematicsMotionFolding";
import { acceptStaged } from "../test/acceptStaged";
import { repeatCurve } from "./repeatCurve";

test("a large origin cannot hide the last pass on another axis", () => {
  for (const origin of [0, 2 ** 34]) {
    const place: IAutoMovieStagedCurve = {
      kind: "place", width: 3, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(
        origin, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        origin + 1, 1, 0, 0, 0, 0, 0.01, 0, 0, 0, 0, 0,
      ),
    };
    assert.equal(repeatCurve(place), place);
    const [result] = acceptStaged(AutoMovieKinematicsMotionFolding.fold({
      pieces: [{ body: 0, holder: -1, interval: { start: 0, end: 2 },
        place, attitude: null, coordinates: [], still: new Float64Array() }],
      corrections: [], demand: null, last: true, tolerance: { distance: 1e-6, angle: 1e-6, time: 1e-6 },
    }));
    assert.ok(result?.place);
    assert.equal(result.place.repeats, undefined);
    for (const second of [0, 1, 1.5, 2])
      for (const side of ["left", "right"] as const) {
        const sample = (source: IAutoMovieStagedCurve) => {
          const data = new Float64Array(6);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(source, second, side, data, data.subarray(3));
          return data;
        };
        assert.deepEqual(sample(result.place), sample(place));
        if (second === 2 && side === "left")
          assert.deepEqual([...sample(result.place)], [origin + 2, 0.01, 0, 1, 0.02, 0]);
      }
  }
});
