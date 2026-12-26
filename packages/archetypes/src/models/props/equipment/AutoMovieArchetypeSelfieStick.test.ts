import { test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeSelfieStick } from "./AutoMovieArchetypeSelfieStick";

test("reports a draw longer than its tubes together", (): void => {
  const { REFERENCE } = AutoMovieArchetypeSelfieStick;
  assertArchetypeFault(
    AutoMovieArchetypeSelfieStick.create({ ...REFERENCE, extension: REFERENCE.sectionLength * 6 }),
    "Each drawn tube keeps its overlap in the one before it.",
  );
});
