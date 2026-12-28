import assert from "node:assert/strict";
import { test } from "vitest";

import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLight as Light } from "./AutoMovieArchetypeLight";

test.each(Light.KINDS)("declares %s through Light.part with its light site", (kind) => {
  const part = Light.part({ kind });
  assert.ok("light" in (part.sites ?? {}), `${kind} exposes light`);
  readObjects({ light: part }, ({ weigh, site }) => {
    assert.ok(weigh("light").mass > 0, `${kind} has positive mass`);
    const out = site("light", "light").out;
    assert.ok(Math.abs(out[1]) > 0.99, `${kind} light faces along Y`);
  });
});
