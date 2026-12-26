import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeSnake as Snake } from "./AutoMovieArchetypeSnake";

test("Snake selects a detailed head without changing physical parts", () => {
  assertDetailSelection(
    (options) => Snake.create({ ...Snake.REFERENCE, ...options }, 1),
    "head",
    [{ segment1: [-90] }, { segment1: [90] }],
  );
});
