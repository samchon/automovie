import type { IAutoMovieInteractionEvent } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { hits } from "./hits";

const record = [
  { id: "a", time: 0.2, target: "ann" },
  { id: "b", time: 0.5, target: "bo" },
  { id: "c", time: 0.9, target: "ann" },
] as unknown as readonly IAutoMovieInteractionEvent[];
const self = { hits: record } as unknown as IHumanPerformanceState;

test("reads the prepared record whole when no subject is named", () => {
  assert.equal(hits(self), record);
});

test("keeps only the hits on the named subject, in record order", () => {
  assert.deepEqual(hits(self, "ann").map((h) => h.id), ["a", "c"]);
  assert.deepEqual(hits(self, "nobody"), []);
});
