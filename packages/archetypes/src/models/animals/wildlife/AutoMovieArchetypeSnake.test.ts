import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { AutoMovieArchetypeSnake } from "./AutoMovieArchetypeSnake";

test("Snake selects a detailed head without changing physical parts", () => {
  const snake = AutoMovieArchetypeSnake.part({ bend: 90 });
  assertPartDualDetail({ snake });
  assertPartDetail(snake, {
    ports: ["tail"],
    state: { segment1: -90 },
    label: "Snake(-90)",
  });
  assertPartDetail(snake, {
    ports: ["tail"],
    state: { segment1: 90 },
    label: "Snake(90)",
  });
});
