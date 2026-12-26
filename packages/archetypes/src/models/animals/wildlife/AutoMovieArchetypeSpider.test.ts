import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeSpider as Spider } from "./AutoMovieArchetypeSpider";

for (const seed of [1, 7])
  test(`Spider selects a detailed abdomen at seed ${seed} without changing physical parts`, () => {
    const params: Spider.IParams = { ...Spider.REFERENCE, length: seed === 1 ? 0.06 : 0.035 };
    assertDetailSelection(
      (options) => Spider.create({ ...params, ...options }, seed),
      "abdomen",
      [{ abdomenJoint1: [20, 0, 0] }, { abdomenJoint1: [-20, 0, 0] }],
    );
  });
