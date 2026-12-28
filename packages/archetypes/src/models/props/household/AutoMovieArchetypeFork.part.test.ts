import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFork as Fork } from "./AutoMovieArchetypeFork";

test("stands a fork on its butt with its tines up", () => {
  assertObjectPart(Fork.part(), { kg: 0.045, size: [0.025, 0.19, undefined] });
  readObjects({ fork: Fork.part() }, ({ site }) => {
    const { at, out, along } = site("fork", "face");
    assertTriple(at, [0, 0.19, 0], "ends of the tines");
    assertTriple(out, [0, 1, 0], "along the fork");
    assertTriple(along, [1, 0, 0], "across the tines");
    // A hold of 12 cm ends where the blade begins.
    assertTriple(site("fork", "grip").at, [0, 0.145 - 0.06, 0], "grip");
  });
});

test("weighs a fork by its own number of tines", () =>
  readObjects(
    {
      three: Fork.part({
        length: 0.2,
        blade: 0.05,
        bladeWidth: 0.03,
        tineLength: 0.03,
        tines: 3,
        gripDiameter: 0.01,
      }),
    },
    ({ weigh }) => {
      // Three tines and two gaps of 6 mm, on a bridge of 2 cm, all of 2 mm sheet.
      const blade: number = (3 * 0.006 * 0.03 + 0.03 * 0.02) * 0.002;
      assertRoundMass(weigh("three").mass, 7850 * (blade + Math.PI * 0.005 ** 2 * 0.15));
    },
  ));
