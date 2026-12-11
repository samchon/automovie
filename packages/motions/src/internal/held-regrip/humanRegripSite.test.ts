import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { humanRegripSite } from "./humanRegripSite";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

const prop = {
  subject: "wrench",
  affordances: [
    { id: "handle", kind: "grip" },
    { id: "head", kind: "grip" },
  ],
} as unknown as IAutoMovieMotionHumanProp;

test("returns the named site of the prop", () => {
  assert.equal(humanRegripSite(prop, "head"), prop.affordances![1]);
});

test("refuses an absent site with the sites the prop declares", () => {
  assert.throws(
    () => humanRegripSite(prop, "blade"),
    (error: unknown): boolean =>
      isHumanMotionAbort(error) &&
      error.kind === "affordance" &&
      error.value === "blade" &&
      error.feasible?.kind === "alternatives" &&
      JSON.stringify(error.feasible.values) === JSON.stringify(["handle", "head"]),
  );
  const bare = { subject: "stone" } as unknown as IAutoMovieMotionHumanProp;
  assert.throws(() => humanRegripSite(bare, "handle"), isHumanMotionAbort);
});
