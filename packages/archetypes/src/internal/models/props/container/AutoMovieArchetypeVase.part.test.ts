import { test } from "vitest";

import { assertTriple } from "../../../test/archetypes/assertTriple";
import { assertObjectPart } from "../../../test/parts/assertObjectPart";
import { assertRoundMass } from "../../../test/parts/assertRoundMass";
import { readObjects } from "../../../test/parts/readObjects";
import { AutoMovieArchetypeVase } from "./AutoMovieArchetypeVase";

test("holds a vase of 30 cm round its middle", () => {
  assertObjectPart(AutoMovieArchetypeVase.part(), { kg: 1.2, size: [0.155, 0.3, 0.155], tolerance: 1e-3 });
  readObjects({ vase: AutoMovieArchetypeVase.part(), tall: AutoMovieArchetypeVase.part({ height: 0.4, wall: 0.004 }) }, (read) => {
    assertTriple(read.site("vase", "body").at, [0, 0.15, 0], "middle");
    assertTriple(read.site("tall", "edge").at, [0, 0.4, 0], "rim");
    // Glass of 2600 kg/m3 round a hollow that is 8 mm narrower and 4 mm shallower.
    const glass: number = Math.PI * (0.0775 ** 2 * 0.4 - 0.0735 ** 2 * 0.396);
    assertRoundMass(read.weigh("tall").mass, 2600 * glass);
  });
});
