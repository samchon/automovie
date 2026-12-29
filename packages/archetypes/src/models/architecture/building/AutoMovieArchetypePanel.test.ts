import { test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypePanel as P } from "./AutoMovieArchetypePanel";

test("preserves physics, sites, and joints while adding distinct high-detail panels", () => {
  assertPartDualDetail({
    pivot: P.pivot(),
    doubleSwing: P.doubleSwing(),
    slide: P.slide(),
  });
});
