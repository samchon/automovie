import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeShovel as Shovel } from "./AutoMovieArchetypeShovel";

test("stands a shovel on the edge of its dished blade", () => {
  // A chord of 220 mm that is 25 mm deep, whose 2 mm sheet ends square to its arc.
  const bend: number = (0.11 * 0.11 + 0.025 * 0.025) / (2 * 0.025);
  const lip: number = (0.002 * (bend - 0.025)) / bend;
  // From the back of the bar, 35 mm thick, to the inner edge of the sheet.
  assertObjectPart(Shovel.part(), { kg: 2.3, size: [0.22, 1.12, 0.0175 + 0.025 + lip] });
});

test("keeps the tread and both hands at the ends of a longer shaft", () =>
  readObjects(
    { short: Shovel.part({ length: 1.12 }), long: Shovel.part({ length: 1.3 }) },
    ({ site, weigh }) => {
      assertTriple(site("long", "grip").at, [0, 1.3 - 0.0175, 0], "the bar");
      assertTriple(site("long", "supportGrip").at, [0, (0.29 + 1.2) / 2, 0], "the shaft");
      assertTriple(site("long", "step").at, [0, 0.29, 0.005], "the tread");
      assertRoundMass(
        weigh("long").mass - weigh("short").mass,
        800 * Math.PI * 0.0175 * 0.0175 * 0.18,
      );
    },
  ));
