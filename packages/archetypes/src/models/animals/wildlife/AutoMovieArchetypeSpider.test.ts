import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeSpider as Spider } from "./AutoMovieArchetypeSpider";

test("Spider selects a detailed abdomen without changing physical parts", () => {
  assertDetailSelection(
    (options) => Spider.create({ ...Spider.REFERENCE, length: 0.06, ...options }, 1),
    "abdomen",
    [{ abdomenJoint1: [20, 0, 0] }, { abdomenJoint1: [-20, 0, 0] }],
  );
});
