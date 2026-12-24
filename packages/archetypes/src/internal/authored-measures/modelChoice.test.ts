import type { AutoMovieModelUnit } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { authoredLimit } from "./authoredLimit";
import { modelChoice } from "./modelChoice";

type Dimension = "length" | "tilt" | "mass";

const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
  length: "m",
  tilt: "degrees",
  mass: "kg",
};

test("stands the author's own piece beside every read model", (): void => {
  const tilt = {
    unit: "degrees",
    minimum: 0,
    maximum: 90,
    required: true,
    source: "It leans.",
  } as const;
  const choices = { grade: { value: "a", options: { a: {} } } } as const;
  assert.deepEqual(
    modelChoice<Dimension>(
      "short",
      { short: { length: 1, mass: 2 }, long: { length: 3, mass: 4 } },
      UNITS,
      { length: "It has a length.", tilt },
      { long: { choices } },
    ),
    {
      value: "short",
      options: {
        short: { figures: { length: 1, mass: 2 } },
        long: { figures: { length: 3, mass: 4 }, choices },
        specimen: {
          limits: { length: authoredLimit("m", "It has a length."), tilt },
        },
      },
    },
  );
});
