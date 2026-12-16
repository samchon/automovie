import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { F_AVERAGE } from "../../test/people/F_AVERAGE";
import { humanHeadTapeSourceMeasure } from "./humanHeadTapeSourceMeasure";
import { humanHeadTapeSourceOf } from "./humanHeadTapeSourceOf";
import { humanHeadTapeSourcePlane } from "./humanHeadTapeSourcePlane";

test("mirrored trials retain the full path length on level and tilted tape planes", (): void => {
  const head = AutoMovieHumanBodyLaw.prepareSources(F_AVERAGE.params).headSource();
  assert.ok(head.success);
  const reader = humanHeadTapeSourceOf(head.value.source.tapeInvariant.part);
  const [lo, hi] = reader.source.domain;
  const front: number = lo + 0.66 * (hi - lo);
  for (const drop of [0, 0.05, 0.15]) {
    const plane = humanHeadTapeSourcePlane(reader, front, front - drop * (hi - lo));
    const full = humanHeadTapeSourceMeasure(reader, plane);
    const trial = humanHeadTapeSourceMeasure(reader, plane, 1, "sagittal");
    assert.ok(Math.abs(full.lengthMm - trial.lengthMm) < 1e-8);
    assert.ok(Math.abs(full.differenceMm - trial.differenceMm) < 1e-8);
  }
});
