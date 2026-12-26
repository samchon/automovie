import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inverse } from "./inverse";
import { transform } from "./transform";
import type {
  IAutoMovieLoftSectionBoundaryControls,
} from "../../../geometry/loft/IAutoMovieLoftSectionBoundaryControls";
import type { IAutoMovieViewSectionField } from "../../../geometry/loft/IAutoMovieViewSectionField";
import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";

describe("inverse", () => {
  test("undoes the log and logit transform of station jets", () => {
    const extents: IAutoMovieViewSectionField.IStationJet[] = [
      [3, 0.5, -0.25],
      [0.02, -0.001, 0.003],
      [40, 2, 0],
      [1, 0, 0],
    ];
    const shoulders: IAutoMovieViewSectionField.IStationJet[] = [
      [0.4, 0.01, -0.02],
      [0.9, -0.3, 0.1],
      [0.05, 0, 0.5],
      [0.5, 0.25, 0.5],
    ];
    const controls: IAutoMovieLoftSectionBoundaryControls = transform({ extents, shoulders });
    [...extents, ...shoulders].forEach(
      (jet: IAutoMovieViewSectionField.IStationJet, q: number): void => {
        const back: IAutoMovieViewSectionField.IStationJet = inverse(
          [controls.value[q]!, controls.slope[q]!, controls.curvature[q]!],
          q < 4,
        );
        jet.forEach((v: number, k: number): void =>
          assert.ok(Math.abs(back[k]! - v) <= 1e-12 * Math.max(1, Math.abs(v)), `${q} ${k}`),
        );
      },
    );
  });

  test("keeps the logistic complement where subtraction would cancel", () => {
    // sigma(40) rounds to 1, but sigma'(40) = e^-40 / (1 + e^-40)^2 stays positive.
    const out: IAutoMovieViewSectionField.IStationJet = inverse([40, 1, 0], false);
    const t: number = AutoMovieGeometryMath.exp(-40);
    assert.equal(out[0], 1);
    assert.ok(Math.abs(out[1] / (t / ((1 + t) * (1 + t))) - 1) < 1e-12);
  });
});
