import assert from "node:assert/strict";
import { test } from "node:test";

import type { IAutoMovieHumanSectionSource } from "@automovie/interface";

import { AutoMovieHumanSiteControls } from "../index";

test("Section controls convert measured girth and preserve supplied shoulders", () => {
  const circle: number = Math.SQRT2 - 1;
  const jet = { first: 0, second: 0 };
  const source: IAutoMovieHumanSectionSource = {
    name: "two circular sites",
    axis: { type: "level", origin: null },
    order: 16,
    samples: 32,
    gap: 5,
    sites: [
      {
        site: "measured",
        station: 20,
        edges: [10, 10, -10, -10],
        fullness: { type: "girth", girth: 20 * Math.PI, jet },
      },
      {
        site: "sourced",
        station: 30,
        edges: [10, 10, -10, -10],
        fullness: { type: "shoulder", shoulder: circle, jet },
      },
    ],
  };

  const prepared = AutoMovieHumanSiteControls.prepare(source).controls;
  assert.ok(prepared !== null);
  assert.equal(prepared.input, source);
  const fullness = prepared.scalars.fullness;
  assert.ok(fullness.kind === "shoulder");
  assert.equal(fullness.shoulder.knots.length, 2);
  assert.ok(Math.abs(fullness.shoulder.knots[0]!.value - circle) < 1e-5);
  assert.equal(fullness.shoulder.knots[1]!.value, circle);
  for (const knot of fullness.shoulder.knots) assert.equal(knot.jet, jet);
});
