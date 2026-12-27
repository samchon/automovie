import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE as M } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { assertTriple } from "../test/archetypes/assertTriple";
import { openPartFixture } from "../test/archetypes/openPartFixture";
import { barTowards } from "./barTowards";

/** A body whose port `tip` stands where the lean and the length of a bar put its far end. */
const barTo = (
  rise: IStandingBodies.Measure,
  ahead: IStandingBodies.Measure,
): IAutoMoviePartAssembly => {
  const { lean, length } = barTowards(rise, ahead);
  return declareStandingBodies({
    base: "body",
    bodies: {
      body: {
        solids: {
          ball: {
            shape: { type: "sphere", radius: 0.1 },
            weight: { type: "measured", kg: 1 },
          },
        },
        ports: {
          tip: {
            at: [
              0,
              M.times(length, M.cosine(lean)),
              M.times(length, M.sine(lean)),
            ],
          },
        },
      },
    },
  });
};

const drawn = (
  part: IAutoMoviePartAssembly,
  values: Readonly<Record<string, number>>,
): IAutoMoviePartUse =>
  A.use(part, {
    values,
    draw: {
      family: "bar",
      units: { rise: "m", ahead: "m" },
      unseeded: "midpoint",
      bands: Object.fromEntries(
        Object.keys(values).map((name) => [
          name,
          {
            minimum: -1,
            maximum: 1,
            unit: "m",
            source: { type: "estimate", reason: "Any bar of the test." },
          },
        ]),
      ),
    },
  });

test("puts the far end of a bar where its rise and its reach say", () => {
  const places = [
    [0.3, 0.4],
    [0.3, -0.4],
    [-0.3, 0.4],
    [-0.3, -0.4],
    [0, 0.4],
    [0, -0.4],
    [0.3, 0],
  ] as const;
  const [rise, ahead] = [quantity<string>("rise"), quantity<string>("ahead")];
  const fixture = openPartFixture(
    Object.fromEntries(
      places.flatMap(([up, on]) => [
        [`stated ${up} ${on}`, barTo(up, on)],
        [`drawn rise ${up} ${on}`, drawn(barTo(rise, on), { rise: up })],
        [`drawn ${up} ${on}`, drawn(barTo(rise, ahead), { rise: up, ahead: on })],
        ...(up < 0
          ? []
          : [[`drawn reach ${up} ${on}`, drawn(barTo(up, ahead), { ahead: on })] as const]),
      ]),
    ),
  );
  try {
    for (const [up, on] of places)
      for (const way of ["stated", "drawn rise", "drawn", "drawn reach"])
        if (way !== "drawn reach" || up >= 0)
          assertTriple(
            fixture.port(`${way} ${up} ${on}`, "tip").at,
            [0, up, on],
            `${way} ${up} ${on}`,
          );
  } finally {
    fixture.close();
  }
});

test("counts the lean of a stated bar on from straight up through the front", () => {
  const leans = [
    [barTowards(0, 1), 90],
    [barTowards(0, -1), -90],
    [barTowards(1, 0), 0],
    [barTowards(-1, 0), 180],
  ] as const;
  for (const [{ lean, length }, degrees] of leans) {
    assert.equal(lean, degrees);
    assert.equal(length, 1);
  }
});
