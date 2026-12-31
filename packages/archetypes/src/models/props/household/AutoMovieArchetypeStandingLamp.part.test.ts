import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStandingLamp } from "./AutoMovieArchetypeStandingLamp";

test.each([
  ["tableLamp", 0.81, 0.41, 0.3, (0.015 + 0.26) / 2],
  ["floorLamp", 3.55, 1.53, 1.3, (0.029 + 1.22) / 2],
] as const)("stands a %s with its light inside the shade", (kind, kg, overall, light, grip) => {
  assertObjectPart(AutoMovieArchetypeStandingLamp.part({ kind }), { kg, size: [undefined, overall, undefined] });
  readObjects({ lamp: AutoMovieArchetypeStandingLamp.part({ kind }) }, ({ site }) => {
    assertTriple(site("lamp", "light").at, [0, light, 0], "lampholder");
    assertTriple(site("lamp", "light").out, [0, 1, 0], "way of the lampholder");
    assertTriple(site("lamp", "grip").at, [0, grip, 0], "middle of the free stem");
    assertTriple(site("lamp", "grip").out, [-1, 0, 0], "way of the hold");
  });
});

test("weighs another shade of a lamp by its cloth and more wires by their steel", () =>
  readObjects({ wide: AutoMovieArchetypeStandingLamp.part({ shade: 0.3, spokes: 5 }) }, ({ weigh }) =>
    assertRoundMass(
      weigh("wide").mass,
      Math.PI *
        (1500 * 0.075 ** 2 * 0.015 +
          7850 * 0.006 ** 2 * (1 - 0.87 ** 2) * 0.285 +
          7850 * 5 * 0.0015 ** 2 * 0.149 +
          675 * (0.15 ** 2 - 0.149 ** 2) * 0.15),
    )));

test.each([0.28, 0.36])("carries a %s m shade on four wires to the inner wall", (shade) => {
  const lamp = AutoMovieArchetypeStandingLamp.part({ shade, wall: 0.002, spokes: 4, spoke: 0.004, stem: 0.32 });
  readPartPieces(lamp, (extent) => {
    const end = shade / 2 - 0.002;
    for (const [index, x, z] of [[0, 0, end], [1, end, 0], [2, 0, -end], [3, -end, 0]] as const) {
      const wire = extent(`spoke${index}`);
      assertTriple([wire.x.low + wire.x.high, wire.y.high, wire.z.low + wire.z.high],
        [x, 0.32, z], `wire ${index} starts on the stem`);
      assertTriple([wire.x.size, wire.y.size, wire.z.size],
        [x === 0 ? 0.004 : end, 0.004, z === 0 ? 0.004 : end], `wire ${index} reaches the shade`);
    }
  });
});
