import { test } from "vitest";

import { assertDetailSelection } from "../../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeSquid as Squid } from "./AutoMovieArchetypeSquid";

for (const seed of [1, 7])
  test(`Squid selects a detailed head at seed ${seed} without changing physical parts`, () => {
    const params: Squid.IParams = { ...Squid.REFERENCE, mantleDiameter: seed === 1 ? 0.07 : 0.08 };
    assertDetailSelection(
      (options) => Squid.create({ ...params, ...options }, seed),
      "head",
      [{ leftFin: [-45] }, { contraction: [1], rightFin: [45] }],
    );
  });
