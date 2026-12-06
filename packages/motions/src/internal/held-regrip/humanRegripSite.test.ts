import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanRegripSite } from "./humanRegripSite";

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
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.value === "blade" &&
      error.feasible?.kind === "alternatives" &&
      JSON.stringify(error.feasible.values) === JSON.stringify(["handle", "head"]),
  );
  const bare = { subject: "stone" } as unknown as IAutoMovieMotionHumanProp;
  assert.throws(() => humanRegripSite(bare, "handle"), AutoMovieMotionHumanRefusal);
});
