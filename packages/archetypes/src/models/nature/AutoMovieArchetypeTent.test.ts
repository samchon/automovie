import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeTent as Tent } from "./AutoMovieArchetypeTent";

for (const seed of [1, 7])
  test(`Tent selects a detailed pegFrontLeft at seed ${seed} without changing physical parts`, () => {
    const params: Tent.IParams = { kind: "reliefFamily" };
    assertDetailSelection(
      (options) => Tent.create({ ...params, ...options }, seed),
      "pegFrontLeft",
      [{ frontLeftFlap: [45] }, { backRightFlap: [90] }],
    );
  });
