import { test } from "vitest";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { portSites } from "../../../internal/test/parts/portSites";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSpinningRod } from "./AutoMovieArchetypeSpinningRod";

test("stands a spinning rod on its butt, stiff or bending", () => {
  // From the end of the crank's knob to the rotor's wire round the spool, and from the back of
  // the spool to the front of the cork.
  const size = [0.055 + 0.02 + 0.004, 2.1, 0.07 + 0.02 + 0.0125] as const;
  assertObjectPart(AutoMovieArchetypeSpinningRod.part(), { kg: 0.4, size });
  assertObjectPart(AutoMovieArchetypeSpinningRod.part({ bow: 8 }), { kg: 0.4, size });
});

test("lays the retrieved line round the spool with each turn of the crank", () =>
  readObjects({ rod: AutoMovieArchetypeSpinningRod.part({ spool: 0.05, retrieve: 0.6 }) }, ({ site, port }) => {
    // The crank hangs 5 cm below the reel at 17 cm and swings back up toward the rod.
    assertTriple(site("rod", "crankGrip").at, [-0.0425, 0.12, -0.07], "at rest");
    assertTriple(site("rod", "crankGrip", { crank: 90 }).at, [-0.0425, 0.17, -0.02], "a quarter");
    for (const crank of [10, 370]) {
      const turn: number = (crank * (0.6 / (Math.PI * 0.05)) * Math.PI) / 180;
      assertTriple(
        port("rod", "joint:rotor", { crank }).along,
        [Math.cos(turn), 0, -Math.sin(turn)],
        `rotor at ${crank}`,
      );
    }
  }));

test("bows from guide to guide toward the reel", () =>
  readObjects({ rod: AutoMovieArchetypeSpinningRod.part({ bow: 10, guides: 4 }) }, ({ site }) => {
    // Four guides stand evenly from the spool's upper end at 215 mm to the tip, each half a
    // wire below its place.
    const spacing: number = (2.1 - 0.215) / 4;
    const foot: number = 2.1 - 0.0005 - 3 * spacing;
    const tip: [number, number, number] = [0, foot, 0];
    for (const [index, link] of [spacing, spacing, spacing + 0.0005].entries()) {
      const turn: number = ((index + 1) * 10 * Math.PI) / 180;
      tip[1] += link * Math.cos(turn);
      tip[2] -= link * Math.sin(turn);
    }
    assertTriple(site("rod", "tip", { bow: 10 }).at, tip, "tip");
    assertTriple(site("rod", "grip", { bow: 10 }).at, [0, 0.06, 0], "grip");
  }));

test("draws the same retrieve against two spool circumferences", () => {
  const rod = portSites(AutoMovieArchetypeSpinningRod.part({
    spool: { dimension: "diameter" }, retrieve: { dimension: "advance" },
  }));
  for (const diameter of [0.05, 0.1]) {
    const fixture = openPartFixture({
      rod: AutoMovieArchetypePart.use(rod, {
        draw: {
          family: "reel", units: { diameter: "m", advance: "m" },
          fixed: { diameter, advance: 0.05 * Math.PI },
        },
      }),
    });
    try {
      assertTriple(fixture.port("rod", "joint:rotor", { crank: 180 }).along,
        diameter === 0.05 ? [-1, 0, 0] : [0, 0, -1], "rotor at half a crank");
    } finally {
      fixture.close();
    }
  }
});
