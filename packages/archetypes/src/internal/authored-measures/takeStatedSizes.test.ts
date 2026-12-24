import type {
  IAutoMovieModelBand,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { takeStatedSizes } from "./takeStatedSizes";

type Dimension = "length" | "slope" | "lean" | "steps" | "width";

const band = (
  minimum: number,
  maximum: number,
  whole?: true,
): IAutoMovieModelBand => ({
  minimum,
  maximum,
  unit: "m",
  source: "published",
  ...(whole === undefined ? {} : { whole }),
});

const limit = (
  key: Dimension,
  minimum: number | null,
  open?: "minimum",
  whole?: true,
): IAutoMovieModelLimit<Dimension> => ({
  required: true,
  minimum,
  maximum: null,
  unit: "m",
  source: `The object has a ${key}.`,
  ...(open === undefined ? {} : { open }),
  ...(whole === undefined ? {} : { whole }),
});

const draw = (
  fixed: IAutoMovieModelDraw<Dimension>["fixed"],
): IAutoMovieModelDraw<Dimension> => ({
  family: "sample",
  units: { length: "m", slope: "m", lean: "m", steps: "m", width: "m" },
  fixed,
  bands: {
    length: band(1, 2),
    slope: band(0, 1),
    lean: band(-1, 1),
    steps: band(2, 20, true),
    width: band(3, 4),
  },
});

test("leaves a draw alone whose author states nothing", (): void => {
  const free = draw({ length: undefined });
  assert.deepEqual(takeStatedSizes(free), free);
});

test("a size that one option fixes takes a limit in that option alone", (): void => {
  const { choices } = takeStatedSizes<Dimension>({
    ...draw({}),
    choices: {
      model: {
        options: {
          own: { bands: { length: band(1, 1.2) }, fixed: { length: 9 } },
          read: { bands: { length: band(1, 1.2) } },
        },
      },
    },
  });
  assert.deepEqual(choices?.model?.options, {
    own: { bands: {}, fixed: { length: 9 }, limits: { length: limit("length", 0, "minimum") } },
    read: { bands: { length: band(1, 1.2) } },
  });
});

test("a stated size takes a limit where its range stood, and a count a whole one", (): void => {
  const taken = takeStatedSizes(draw({ length: 9, slope: 0, lean: -3, steps: 40 }));
  assert.deepEqual(taken.bands, { width: band(3, 4) });
  assert.deepEqual(taken.limits, {
    length: limit("length", 0, "minimum"),
    slope: limit("slope", 0),
    lean: limit("lean", null),
    steps: limit("steps", 0, "minimum", true),
  });
});

test("a size with a range at two levels takes one limit", (): void => {
  const taken = takeStatedSizes<Dimension>({
    ...draw({ length: 9 }),
    choices: {
      kind: {
        value: "short",
        options: { short: { bands: { length: band(1, 1.2), width: band(3, 3) } } },
      },
    },
  });
  assert.deepEqual(taken.limits, { length: limit("length", 0, "minimum") });
  assert.deepEqual(taken.choices?.kind, {
    value: "short",
    options: { short: { bands: { width: band(3, 3) } } },
  });
});
