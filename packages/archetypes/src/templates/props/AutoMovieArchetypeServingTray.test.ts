import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeServingTray } from "./AutoMovieArchetypeServingTray";

test.each([
  ["smorling", [0.36, 0.03, 0.2]],
  ["grilltider", [0.4, 0.02, 0.3]],
  ["smula", [0.52, 0.03, 0.35]],
] as const)("lays the serving tray %s at its size and mass", (model, size) =>
  assertObjectPart(AutoMovieArchetypeServingTray.part({ model }), { kg: 0.7, size }),
);

test("carries a serving tray by both ends, flat hand and floor socket", () =>
  readObjects({ tray: AutoMovieArchetypeServingTray.part() }, ({ site }) => {
    for (const [name, side] of [["leftGrip", 1], ["rightGrip", -1]] as const) {
      const grip = site("tray", name);
      assertTriple(grip.at, [side * 0.18, 0.015, 0], name);
      assertTriple(grip.out, [side, 0, 0], `${name} looks out`);
      assertTriple(grip.along, [0, 0, 1], `${name} along the end`);
    }
    assertTriple(site("tray", "push").out, [0, -1, 0], "underside");
    assertTriple(site("tray", "rest").at, [0, 0.012, 0], "glass on the floor");
  }));

test("weighs an authored tray by its shell", () =>
  readObjects(
    { own: AutoMovieArchetypeServingTray.part({ width: 0.3, depth: 0.2, height: 0.04, wall: 0.01 }) },
    ({ weigh }) => {
      const kg = 800 * (0.3 * 0.2 * 0.04 - 0.28 * 0.18 * 0.03);
      if (Math.abs(weigh("own").mass - kg) > 1e-9) throw new Error(`tray mass ${weigh("own").mass}`);
    },
  ));

test("accepts specimen model with explicit dimensions and material density", () =>
  readObjects(
    {
      specimen: AutoMovieArchetypeServingTray.part({
        model: "specimen",
        matter: "steel",
        width: 0.5,
        depth: 0.4,
        height: 0.05,
        wall: 0.006,
      }),
    },
    ({ weigh, extent }) => {
      const kg = 7850 * (0.5 * 0.4 * 0.05 - 0.488 * 0.388 * 0.044);
      if (Math.abs(weigh("specimen").mass - kg) > 1e-9) throw new Error(`specimen mass ${weigh("specimen").mass}`);
      const size = extent("specimen");
      if (Math.abs(size.max.x - size.min.x - 0.5) > 1e-9) throw new Error("specimen width");
      if (Math.abs(size.max.z - size.min.z - 0.4) > 1e-9) throw new Error("specimen depth");
    },
  ));
