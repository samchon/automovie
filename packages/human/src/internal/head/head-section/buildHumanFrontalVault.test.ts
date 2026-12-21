import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanConicLoft } from "../../../generation/body/surface/AutoMovieHumanConicLoft";
import { HUMAN_F1_TRUNK } from "../../native-body/HUMAN_F1_TRUNK";
import { HUMAN_F1_TRUNK_CROWN } from "../../native-body/HUMAN_F1_TRUNK_CROWN";

test("the frontal arc retreats progressively through the final full scalp ring", () => {
  const source = AutoMovieHumanConicLoft.source(HUMAN_F1_TRUNK);
  const surface = AutoMovieGeometryViewLoft.create(source).surface!;
  const ring = HUMAN_F1_TRUNK_CROWN.from;
  for (let i = -8; i <= 8; ++i) {
    const phase = i / 20;
    let previous = Infinity;
    let retreat = 0;
    for (let s = ring - 10; s <= ring + 6; s += 2) {
      const sample = surface.jet(s, phase);
      assert.ok(sample.success);
      const x = sample.value.p[0];
      if (Number.isFinite(previous)) {
        assert.ok(previous - x > retreat, JSON.stringify({ phase, s, x, previous, retreat }));
        retreat = previous - x;
      }
      previous = x;
    }
  }
});
