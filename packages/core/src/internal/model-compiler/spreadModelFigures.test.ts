import type { IAutoMovieModelFigures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { spreadModelFigures } from "./spreadModelFigures";

const FIGURES: IAutoMovieModelFigures = {
  rows: {
    brougham: { wheelbase: 2.3 },
    victoria: { wheelbase: 2.7, track: 1.4 },
    gig: { track: 1.5 },
    landau: undefined,
    surrey: { wheelbase: 2.5 },
  },
  dimension: "wheelbase",
  unit: "m",
  source: "two collections",
};

describe("spreadModelFigures", () => {
  it("reaches from the least to the greatest figure and skips what is missing", () => {
    assert.deepEqual(spreadModelFigures(FIGURES), {
      minimum: 2.3,
      maximum: 2.7,
      unit: "m",
      source: "two collections",
    });
  });

  it("keeps one read figure as a fixed band", () => {
    const { minimum, maximum, provisional } = spreadModelFigures({
      ...FIGURES,
      rows: { only: { wheelbase: 2.4 } },
      provisional: true,
    });
    assert.deepEqual([minimum, maximum, provisional], [2.4, 2.4, true]);
  });

  it("takes an end read elsewhere, unless it leaves a figure out", () => {
    const { minimum, maximum } = spreadModelFigures({
      ...FIGURES,
      least: 2,
      most: 3,
    });
    assert.deepEqual([minimum, maximum], [2, 3]);
    assert.throws(() => spreadModelFigures({ ...FIGURES, least: 2.4 }), /beyond/);
    assert.throws(() => spreadModelFigures({ ...FIGURES, most: 2.6 }), /beyond/);
    for (const ends of [
      { least: -Infinity },
      { most: Infinity },
      { least: NaN },
      { most: NaN },
    ])
      assert.throws(
        () => spreadModelFigures({ ...FIGURES, ...ends }),
        /cannot run/,
      );
  });

  it("refuses a dimension no model gives and a figure that is no number", () => {
    assert.throws(
      () => spreadModelFigures({ ...FIGURES, dimension: "height" }),
      /no read model/,
    );
    assert.throws(
      () =>
        spreadModelFigures({ ...FIGURES, rows: { broken: { wheelbase: NaN } } }),
      /"broken"/,
    );
  });
});
