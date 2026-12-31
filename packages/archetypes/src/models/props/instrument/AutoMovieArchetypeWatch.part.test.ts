import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWatch } from "./AutoMovieArchetypeWatch";

// Casio's F-91W: a case of 35.2 mm by 38.2 mm by 8.5 mm, 21 g with its strap.
test("lays the watch flat at its maker's size and mass", () =>
  assertObjectPart(AutoMovieArchetypeWatch.part(), { kg: 0.021, size: [0.0352, 0.0105, 0.22] }));

// A strap of 2 mm round a wrist of 60 mm by 45 mm. The low ring's flat links leave at most 1 % of
// the oval's half width.
test("closes the watch round a wrist", () =>
  assertObjectPart(AutoMovieArchetypeWatch.part({ wristDiameter: 0.06, wristDepth: 0.045 }), {
    kg: 0.021,
    size: [0.0352, 0.0575, 0.064],
    tolerance: 6e-4,
  }));

test("turns the crown and the hands of a watch to every limit", () =>
  assertObjectPart(
    AutoMovieArchetypeWatch.part({ crownDiameter: 0.006, minuteLength: 0.012, kg: 0.03 }),
    { kg: 0.03 },
  ));

test("reads the dial of the watch and clasps it, flat and worn", () =>
  readObjects(
    { flat: AutoMovieArchetypeWatch.part(), worn: AutoMovieArchetypeWatch.part({ wristDiameter: 0.06, wristDepth: 0.045 }) },
    ({ site }) => {
      for (const [id, name, at, out] of [
        ["flat", "face", [0, 0.0105, 0], [0, 1, 0]],
        ["flat", "bezel", [0, 0.0105, -0.01719], [0, 1, 0]],
        ["flat", "wear", [0, 0, 0], [0, -1, 0]],
        ["flat", "clasp", [0, 0.0015, 0.1055], [0, 0, 1]],
        ["worn", "face", [0, 0.0575, 0], [0, 1, 0]],
        ["worn", "wear", [0, 0.047, 0], [0, -1, 0]],
        ["worn", "clasp", [0, 0.0015, 0], [0, -1, 0]],
      ] as const) {
        const read = site(id, name);
        assertTriple(read.at, at, `${id} ${name} place`);
        assertTriple(read.out, out, `${id} ${name} way`);
      }
    },
  ));

test("turns the hour hand of the watch a twelfth of the minute hand, apart from the crown", () =>
  readObjects(
    { watch: AutoMovieArchetypeWatch.part({ crownDiameter: 0.006, crownSide: "left", minuteLength: 0.012 }) },
    ({ site }) => {
      // Each hand is 0.36 mm thick, the minute hand on top, and the hour hand 7.8 mm long.
      const quarter = { minuteHand: 90 };
      const turned: number = (7.5 * Math.PI) / 180;
      for (const [name, noon, later] of [
        ["minuteHandTip", [0, 0.01122, -0.012], [0.012, 0.01122, 0]],
        [
          "hourHandTip",
          [0, 0.01086, -0.0078],
          [0.0078 * Math.sin(turned), 0.01086, -0.0078 * Math.cos(turned)],
        ],
      ] as const) {
        assertTriple(site("watch", name).at, noon, `${name} at noon`);
        assertTriple(site("watch", name, { crown: 90 }).at, noon, `${name} beside the crown`);
        assertTriple(site("watch", name, quarter).at, later, `${name} at a quarter past`);
      }
      // The crown stands 4.5 mm out at 9 o'clock and turns about the way it points.
      const [rest, wound] = [site("watch", "crownPinch"), site("watch", "crownPinch", { crown: 90 })];
      for (const { at } of [rest, wound, site("watch", "crownPinch", quarter)])
        assertTriple(at, [-0.01985, 0.00625, 0], "crown");
      assertTriple(rest.out, [0, 1, 0], "crown at rest");
      assertTriple(wound.out, [0, 0, -1], "crown wound");
    },
  ));
