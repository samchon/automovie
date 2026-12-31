import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMoviePartAssembly, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { declareStandingBodies } from "../part-templates/declareStandingBodies";
import { passedOn } from "../part-templates/mechanism/passedOn";
import { assertTriple } from "../test/archetypes/assertTriple";
import { openPartFixture } from "../test/archetypes/openPartFixture";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import { barTowards } from "./barTowards";

/** A body whose port `tip` stands where the lean and the length of a bar put its far end. */
const barTo = (
  rise: IStandingBodies.Measure,
  ahead: IStandingBodies.Measure,
): IAutoMoviePartAssembly => {
  const bars: IQuadrupedFigure.IBars = { bindings: {}, units: {}, laws: {} };
  const { lean, length } = barTowards(bars, "bar", rise, ahead, "m");
  const body = declareStandingBodies({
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
              MEASURE.times(length, MEASURE.cosine(lean)),
              MEASURE.times(length, MEASURE.sine(lean)),
            ],
          },
        },
      },
    },
  });
  return passedOn(body, {
    bindings: bars.bindings,
    draw: { family: "bar", units: bars.units, laws: bars.laws },
  });
};

const drawn = (
  part: IAutoMoviePartAssembly,
  values: Readonly<Record<string, number>>,
): IAutoMoviePartUse =>
  AutoMovieArchetypePart.use(part, {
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
    [-0.3, 0],
  ] as const;
  const [rise, ahead] = [quantity<string>("rise"), quantity<string>("ahead")];
  const fixture = openPartFixture(
    Object.fromEntries(
      places.flatMap(([up, on]) => [
        [`stated ${up} ${on}`, barTo(up, on)],
        [`drawn rise ${up} ${on}`, drawn(barTo(rise, on), { rise: up })],
        [`drawn ${up} ${on}`, drawn(barTo(rise, ahead), { rise: up, ahead: on })],
        [`drawn reach ${up} ${on}`, drawn(barTo(up, ahead), { ahead: on })],
      ]),
    ),
  );
  try {
    for (const [up, on] of places)
      for (const way of ["stated", "drawn rise", "drawn", "drawn reach"])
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
  for (const [up, forward, degrees] of [[0, 1, 90], [0, -1, -90], [1, 0, 0], [-1, 0, 180]] as const) {
    const bars: IQuadrupedFigure.IBars = { bindings: {}, units: {}, laws: {} };
    barTowards(bars, "bar", up, forward, "m");
    const result = AutoMovieGeometryModel.resolveDraw({
      family: "bar", units: bars.units, laws: bars.laws,
      fixed: { barUp: up, barForward: forward },
    });
    assert.ok(result.success);
    assert.equal(result.value.dimensions.barInclination, degrees);
    assert.equal(result.value.dimensions.barDistance, 1);
  }
});
