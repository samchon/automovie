import assert from "node:assert/strict";
import { test } from "vitest";
import { canonicalDrawingEnvironment } from "../test/engine/canonicalDrawingEnvironment";

import type { IOccurrence } from "./IOccurrence";
import { openingOccurrences } from "./openingOccurrences";

void test("measures each opening by its profile hull, keeping its fill model and host boundary", (): void => {
  const occurrences: IOccurrence[] = openingOccurrences(canonicalDrawingEnvironment());
  const place = { kind: "opening", building: "unit-a", boundary: "north", separates: ["hall"] };
  // The oculus is two half circles of radius 0.3 m on a 0.6 m chord.
  assert.deepEqual(occurrences, [
    { id: "front-door", kind: "door", model: "leaf", width: 0.9, height: 2.1, basis: "profile", place },
    { id: "oculus", kind: "window", model: null, width: 0.6, height: 0.6, basis: "profile", place },
    { id: "vent", kind: "vent", model: null, width: null, height: null, basis: "unmeasured", place },
  ]);
});
