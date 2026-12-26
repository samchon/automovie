import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeFrog as Frog } from "./AutoMovieArchetypeFrog";

for (const seed of [1, 7])
  test(`Frog selects a detailed trunk at seed ${seed} without changing physical parts`, () => {
    const params: Frog.IParams = { ...Frog.REFERENCE, length: seed === 1 ? 0.09 : 0.125 };
    assertDetailSelection(
      (options) => Frog.create({ ...params, ...options }, seed),
      "trunk",
      [{ leftHindJoint2: [0, 0, 20] }, { rightForeJoint2: [25, 0, 0] }],
    );
  });
