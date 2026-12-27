import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeTent as Tent } from "./AutoMovieArchetypeTent";

test("Tent selects a detailed pegFrontLeft without changing physical parts", () => {
  assertDetailSelection(
    (options) => Tent.create({ kind: "reliefFamily", ...options }, 1),
    "pegFrontLeft",
    [{ frontLeftFlap: [45] }, { backRightFlap: [90] }],
  );
});
