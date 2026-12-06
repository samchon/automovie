import { AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { CAMEL_COHORTS_MEASURES } from "./CAMEL_COHORTS_MEASURES";
import { CAMEL_CONSTRUCTION } from "./CAMEL_CONSTRUCTION";
import { createCamel } from "./createCamel";

describe("createCamel", (): void => {
  test("places the hump behind the back centre with radius proportional to cohort withers", (): void => {
    const camel = createCamel({ mass: 450, cohort: "maur1" });
    const hump = camel.parts.find((part) => part.id === "hump");
    assert.ok(hump !== undefined && hump.geometry.type === "primitive" && hump.geometry.shape.type === "sphere");
    const expectedRadius: number = CAMEL_COHORTS_MEASURES.maur1.withers * CAMEL_CONSTRUCTION.humpRadius;
    assert.ok(Math.abs(hump.geometry.shape.radius - expectedRadius) <= 1e-12);
    assert.ok(hump.transform !== null);
    assert.ok(hump.transform.translation.z < 0);
    assert.ok(AutoMovieEngineVector3.length(hump.transform.translation) > 0);
  });

  test("draws deterministic cohort dimensions from seed and refuses non-positive mass", (): void => {
    const first = createCamel({ mass: 420 }, 17);
    const second = createCamel({ mass: 420 }, 17);
    assert.equal(first.dimensions.withersHeight, second.dimensions.withersHeight);
    assert.throws((): unknown => createCamel({ mass: 0 }), AutoMovieArchetypeRefusal);
  });
});
