import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { propOf } from "./propOf";

test("reads the prop a site names and refuses a site that names none", () => {
  assert.equal(propOf({ type: "site", entity: "cup", site: "handle" } as never), "cup");
  assert.throws(
    () => propOf({ type: "site", site: "handle" } as never),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "affordance" && error.value === "handle",
  );
});
