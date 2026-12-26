import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeCrab as Crab } from "./AutoMovieArchetypeCrab";

for (const seed of [1, 7])
  test(`Crab selects a detailed shell at seed ${seed} without changing physical parts`, () => {
    const params: Crab.IParams = { ...Crab.REFERENCE, width: seed === 1 ? 0.15 : 0.23 };
    assertDetailSelection(
      (options) => Crab.create({ ...params, ...options }, seed),
      "shell",
      [{ leftClawJoint3: [22.5] }, { rightClawJoint3: [45] }],
    );
  });
