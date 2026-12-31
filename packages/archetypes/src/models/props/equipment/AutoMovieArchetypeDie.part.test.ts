import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertStacks } from "../../../internal/test/equipment-parts/assertStacks";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDie } from "./AutoMovieArchetypeDie";

type Triple = readonly [number, number, number];

const cross = ([a, b, c]: Triple, [x, y, z]: Triple): Triple => [
  b * z - c * y,
  c * x - a * z,
  a * y - b * x,
];

// Half of each print, a hundredth of a millimetre, stands off its side.
test("rests the common die at its size and mass", () =>
  assertObjectPart(AutoMovieArchetypeDie.part(), { kg: 0.005, size: [0.016, 0.016, 0.016], tolerance: 2.1e-5 }));

test("prints one to six on the die, opposite sides adding to seven", () => {
  const part: IAutoMoviePartAssembly = AutoMovieArchetypeDie.part();
  const marked: IAutoMoviePartAssembly = {
    ...part,
    ports: {
      ...part.ports,
      ...Object.fromEntries(
        [1, 2, 3, 4, 5, 6].map((number) => [
          `side${number}`,
          { use: "object", name: `piece:pip${number}At1` },
        ]),
      ),
    },
  };
  for (const number of [1, 2, 3, 4, 5, 6])
    assert.equal(
      Object.keys(part.uses).filter((name) => name.startsWith(`pip${number}At`)).length,
      number,
    );
  readObjects({ die: marked }, ({ port }) => {
    /** Where the print of a number looks. */
    const way = (number: number): Triple => {
      const { along, out } = port("die", `side${number}`);
      return cross(along, out);
    };
    for (const number of [1, 2, 3]) {
      const [x, y, z] = way(number);
      assertTriple(way(7 - number), [-x, -y, -z], `${7 - number} lies across ${number}`);
      const [px, py, pz] = port("die", `side${number}`).at;
      assertTriple([px, py, pz], [0.008 * x, 0.008 + 0.008 * y, 0.008 * z], `side ${number}`);
    }
    assertTriple(way(1), [0, 1, 0], "one is up");
    assertTriple(cross(way(2), way(3)), way(1), "one, two and three run counterclockwise");
  });
});

test("stacks one die on another", () => assertStacks(AutoMovieArchetypeDie.part(), 0.016));

test("draws the side of a die", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeDie.part(drawn), {
    side: { band: trialBand(0.01, 0.025), read: ({ site }) => site("top")[1] },
  }));

test("weighs a die of the common size as acrylic", () =>
  readObjects({ same: AutoMovieArchetypeDie.part({ side: 0.016 }) }, ({ weigh }) => {
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 0.005) <= 0.0002, `${mass} kg`);
  }));
