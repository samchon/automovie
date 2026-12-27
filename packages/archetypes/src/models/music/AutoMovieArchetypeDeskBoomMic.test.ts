import { test } from "vitest";

import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeDeskBoomMic } from "./AutoMovieArchetypeDeskBoomMic";

test("reports an arm whose end hangs below its shoulder", (): void => {
  const { REFERENCE } = AutoMovieArchetypeDeskBoomMic;
  assertArchetypeFault(
    AutoMovieArchetypeDeskBoomMic.create({ ...REFERENCE, upperDrop: REFERENCE.lowerRise * 1.1 }),
    "The arm's end stays above the shoulder.",
  );
});
