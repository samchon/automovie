import type { IAutoMovieModelDraw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ruleLimit } from "./ruleLimit";
import { withReference } from "./withReference";

type Dimension = "length" | "mass" | "width";

const UNITS = { length: "m", mass: "kg", width: "m" } as const;

const draw = (
  kind: "ruled" | "free",
  fixed: Partial<Record<Dimension, number>> = {},
): IAutoMovieModelDraw<Dimension> => ({
  family: "example",
  units: UNITS,
  fixed,
  limits: {},
  choices: {
    kind: {
      value: kind,
      options: {
        ruled: { limits: { mass: ruleLimit<Dimension>("kg", 2, null, "A rule") } },
        free: {},
      },
    },
  },
});

test("bounds a reference size above zero and gives way to the author's own", (): void => {
  const result = withReference<Dimension>(draw("free", { length: 3 }), {
    length: 1,
    mass: 2,
    width: undefined,
  });
  assert.deepEqual(result.fixed, { length: 3, mass: 2 });
  assert.deepEqual(Object.keys(result.limits ?? {}), ["length", "mass"]);
});

test("leaves a size that the chosen option bounds to that bound alone", (): void => {
  const result = withReference<Dimension>(draw("ruled"), { length: 1, mass: 2 });
  assert.deepEqual(result.fixed, { length: 1, mass: 2 });
  assert.deepEqual(Object.keys(result.limits ?? {}), ["length"]);
});
