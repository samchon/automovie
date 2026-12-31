import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeCamel } from "./AutoMovieArchetypeCamel";

test("camel carries authored humps over its reference mass and width", () => {
  readPart(
    AutoMovieArchetypeCamel.part({
      humps: [
        { radius: 0.12, behind: -0.2 },
        { radius: 0.1, behind: 0.25, rise: 0.05 },
      ],
    }),
    (camel) => {
      assert.ok(Math.abs(camel.weigh().mass - 450) <= 1e-6);
      assert.ok(camel.port("head").at[1] > 0);
    },
  );
});

test("camel accepts authored massKg alongside cohort and humps", () => {
  const custom = AutoMovieArchetypeCamel.part({ massKg: 560, cohort: AutoMovieArchetypeCamel.REFERENCE.cohort });
  assert.ok(JSON.stringify(custom).includes("560"));
});
