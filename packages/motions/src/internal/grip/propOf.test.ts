import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { propOf } from "./propOf";

test("reads the prop a site names and refuses a site that names none", () => {
  assert.equal(propOf({ type: "site", entity: "cup", site: "handle" }), "cup");
  assert.throws(
    () => propOf({ type: "site", site: "handle" }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "affordance" && error.value === "handle",
  );
});
