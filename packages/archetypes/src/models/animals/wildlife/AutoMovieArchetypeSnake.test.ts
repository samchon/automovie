import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeSnake as Snake } from "./AutoMovieArchetypeSnake";

for (const seed of [1, 7])
  test(`Snake selects a detailed head at seed ${seed} without changing physical parts`, () => {
    const params: Snake.IParams = Snake.REFERENCE;
    assertDetailSelection(
      (options) => Snake.create({ ...params, ...options }, seed),
      "head",
      [{ segment1: [-90] }, { segment1: [90] }],
    );
  });
