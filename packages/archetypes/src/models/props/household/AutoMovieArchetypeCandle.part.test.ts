import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCandle } from "./AutoMovieArchetypeCandle";

test("stands a candle on its base and lights it at the end of its wick", () => {
  assertObjectPart(AutoMovieArchetypeCandle.part(), { kg: 0.0645, size: [undefined, 0.255, undefined] });
  readObjects({ candle: AutoMovieArchetypeCandle.part() }, ({ site }) => {
    assertTriple(site("candle", "light").at, [0, 0.255, 0], "flame");
    assertTriple(site("candle", "grip").at, [0, 0.1275, 0], "hold");
  });
});

test("weighs an author's own candle by its wax and its wick", () =>
  readObjects(
    { stub: AutoMovieArchetypeCandle.part({ length: 0.1, diameter: 0.05, wick: 0.01, wire: 0.002 }) },
    ({ weigh }) =>
      // Wax floats at 900 kg/m3, and the woven wick has half the density of its fibre.
      assertRoundMass(
        weigh("stub").mass,
        Math.PI * (900 * 0.025 ** 2 * 0.09 + 675 * 0.001 ** 2 * 0.01),
      ),
  ));
