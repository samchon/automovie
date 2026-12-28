import { AutoMovieGeometryMath } from "@automovie/geometry";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertTurnsAlone } from "../../internal/test/parts/assertTurnsAlone";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeGuitar as Guitar } from "./AutoMovieArchetypeGuitar";

const PEGS: readonly string[] = [1, 2, 3, 4, 5, 6].map((n) => `string${n}Peg`);
const { strings, frets } = Guitar.BUILD;

// From the strap button 9.8 mm behind the tail at -0.508 m it goes to the end of the headstock,
// 190 mm beyond the nut, which stands 0.64516 m * (1 - 2^(-14/12)) from the joint. The sixth
// string lies highest, 13.3 mm over the soundboard at the saddle.
test("lays the guitar part on its back with its strings and pegs", () =>
  assertObjectPart(Guitar.part(), {
    kg: 1.9277675725,
    size: [1.06555, 0.13711, 0.396875],
    tolerance: 2e-3,
    bare: PEGS,
  }));

test("weighs a guitar part of stated sizes by its matter", () =>
  assertMatterMass(Guitar.part({ bodyLength: 0.508 }), 1.9277675725));

test("stops each string of the guitar part midway between two frets for either hand", () =>
  readObjects(
    { right: Guitar.part(), left: Guitar.part({ handed: "left" }) },
    ({ site }) => {
      const scale: number = 0.64516;
      const nut: number = 0.04445;
      const saddle: number = 0.05476875;
      const joint: number = scale * (1 - AutoMovieGeometryMath.pow(2, -14 / 12));
      const face: number = 0.123825 + 0.29 * 0.022;
      for (const [hand, side] of [["right", 1], ["left", -1]] as const)
        for (const n of [1, 12, frets]) {
          const share: number =
            1 -
            (AutoMovieGeometryMath.pow(2, -(n - 1) / 12) +
              AutoMovieGeometryMath.pow(2, -n / 12)) /
              2;
          const x: number = joint - share * scale;
          const span: number = (1 - share) * strings.span * nut + share * saddle;
          const height: number =
            face + nut * (strings.nut + share * (strings.saddle - strings.nut));
          assertTriple(site(hand, `fret${n}`).at, [x, face + 0.024 * nut, 0], `${hand} fret ${n}`);
          for (let i = 1; i <= 6; ++i)
            assertTriple(
              site(hand, `string${i}Fret${n}`).at,
              [x, height, side * (0.5 - (i - 1) / 5) * span],
              `${hand} string ${i} at fret ${n}`,
            );
        }
    },
  ));

test("turns each peg of the guitar part alone", () => assertTurnsAlone(Guitar.part(), PEGS));
