import { canonicalDrawingEnvironment } from "../../../../../tooling/test-runner/src/support/engine/canonicalDrawingEnvironment";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IOccurrence } from "./IOccurrence";
import { connectorOccurrences } from "./connectorOccurrences";

void test("reads a constant section pair, or the least of the sampled sections", (): void => {
  const occurrences: IOccurrence[] = connectorOccurrences(canonicalDrawingEnvironment());
  const place = { kind: "connector", building: "unit-a", stops: ["hall", "roof-deck"] };
  assert.deepEqual(occurrences, [
    { id: "roof-stair", kind: "stair", model: null, width: 1.2, height: 2.1, basis: "profile", place },
    { id: "service-ramp", kind: "ramp", model: null, width: 1.2, height: 2.2, basis: "profile", place },
  ]);
});
