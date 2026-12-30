import { describe, test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeKeyRing } from "./AutoMovieArchetypeKeyRing";

const { REFERENCE, create } = AutoMovieArchetypeKeyRing;
/** Two keys that meet. */
const MEETING = /key\S* enters .* into key/;

describe("AutoMovieArchetypeKeyRing", (): void => {
  test("requires at least one key on the standalone model", () => {
    assertArchetypeFault(create({ ...REFERENCE, keyCount: 0 }), /keyCount|at least one key/i);
    prepareArchetype(create({ ...REFERENCE, keyCount: 1 }));
  });

  test("reports a wire thicker than the bow's hole", (): void => {
    // The hole is 0.34 of a bow 22 mm wide, 7.48 mm.
    assertArchetypeFault(create({ ...REFERENCE, keyCount: 1, wireDiameter: 0.0075 }), "The wire passes the hole of each bow.");
  });

  test("holds as many keys as one turn of the ring and reports one more", (): void => {
    prepareArchetype(create({ ...REFERENCE, keyCount: 18 }));
    assertArchetypeFault(create({ ...REFERENCE, keyCount: 19 }), "The keys share one turn of the ring.");
  });

  test("hangs thicker keys when they stand further apart", (): void => {
    const thick = { ...REFERENCE, keyCount: 3, keyThickness: 0.004 };
    assertArchetypeFault(create(thick), MEETING);
    prepareArchetype(create({ ...thick, keyStep: 40 }));
  });

  test("reports keys that meet only when both swing the same way", (): void => {
    const near = { ...REFERENCE, keyCount: 3, keyStep: 12 };
    assertArchetypeFault(create(near), MEETING);
    prepareArchetype(create({ ...near, swingTravel: 20 }));
  });
});
