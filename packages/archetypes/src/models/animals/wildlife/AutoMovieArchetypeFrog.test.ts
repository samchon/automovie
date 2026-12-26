import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeFrog as Frog } from "./AutoMovieArchetypeFrog";

test("Frog selects a detailed trunk without changing physical parts", () => {
  assertDetailSelection(
    (options) => Frog.create({ ...Frog.REFERENCE, length: 0.09, ...options }, 1),
    "trunk",
    [{ leftHindJoint2: [0, 0, 20] }, { rightForeJoint2: [25, 0, 0] }],
  );
});
