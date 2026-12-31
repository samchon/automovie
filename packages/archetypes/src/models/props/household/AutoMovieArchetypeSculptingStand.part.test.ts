import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSculptingStand } from "./AutoMovieArchetypeSculptingStand";

test("stands a sculptor's stand and turns its disc with the edge that is pinched", () => {
  assertObjectPart(AutoMovieArchetypeSculptingStand.part(), { kg: 14, size: [undefined, 1.05, undefined] });
  readObjects({ stand: AutoMovieArchetypeSculptingStand.part() }, ({ site }) => {
    assertTriple(site("stand", "top").at, [0, 1.05, 0], "place of the work");
    assertTriple(site("stand", "edge").at, [0, 1.0375, 0.175], "edge at rest");
    const turned = site("stand", "edge", { turn: 450 });
    assertTriple(turned.at, [0.175, 1.0375, 0], "edge after a turn and a quarter");
    assertTriple(turned.out, [1, 0, 0], "way of the edge");
  });
});

test("weighs an author's own sculptor's stand by its base, its tube and its wooden disc", () =>
  readObjects(
    {
      low: AutoMovieArchetypeSculptingStand.part({
        height: 0.8,
        discDiameter: 0.3,
        discThickness: 0.02,
        columnDiameter: 0.04,
        baseDiameter: 0.4,
        baseThickness: 0.02,
      }),
    },
    ({ weigh }) =>
      assertRoundMass(
        weigh("low").mass,
        Math.PI *
          (1800 * 0.2 ** 2 * 0.02 +
            7850 * (0.02 ** 2 - 0.0176 ** 2) * 0.76 +
            800 * 0.15 ** 2 * 0.02),
      ),
  ));
