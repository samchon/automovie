import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeCrab as Crab } from "./AutoMovieArchetypeCrab";

test("Crab selects a detailed shell without changing physical parts", () => {
  assertDetailSelection(
    (options) => Crab.create({ ...Crab.REFERENCE, width: 0.15, ...options }, 1),
    "shell",
    [{ leftClawJoint3: [22.5] }, { rightClawJoint3: [45] }],
  );
});
