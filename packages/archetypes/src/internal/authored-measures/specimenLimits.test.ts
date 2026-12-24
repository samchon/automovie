import type { AutoMovieModelUnit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { authoredLimit } from "./authoredLimit";
import { specimenLimits } from "./specimenLimits";

type Dimension = "length" | "width" | "mass" | "seat";

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  length: "m",
  width: "m",
  mass: "kg",
  seat: "m",
};

test("asks a specimen for what any read model gives and nothing settles", (): void => {
  const limits = specimenLimits<Dimension>(
    [{ length: 1, seat: 0.4 }, { length: 2, mass: 9, width: undefined }],
    UNITS,
    ["seat"],
  );
  assert.deepEqual(limits, {
    length: authoredLimit("m", "The specimen has a length."),
    mass: authoredLimit("kg", "The specimen has a mass."),
  });
});
