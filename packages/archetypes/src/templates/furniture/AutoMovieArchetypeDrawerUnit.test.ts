import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeDrawerUnit } from "./AutoMovieArchetypeDrawerUnit";

const INCH = 0.0254;

test("pulls each drawer of a chest by itself, its slides half as far", (): void => {
  for (const [model, travel] of [
    [undefined, 14 * INCH],
    ["3832-E12", 12 * INCH],
    ["3832-E14", 14 * INCH],
    ["3832-E16", 16 * INCH],
  ] as const)
    readPart(AutoMovieArchetypeDrawerUnit.part({ model }), (chest) => {
      // Three bays of 0.3 m, each pull 3.6 cm before the front.
      for (const [bay, height] of [
        [1, 0.15],
        [2, 0.45],
        [3, 0.75],
      ] as const) {
        chest.stands(`pull${bay}`, [0, height, 0.261], [0, 0, 1]);
        for (const out of [0.1, travel]) {
          chest.shifts(`pull${bay}`, { [`drawer${bay}`]: out }, [0, 0, out]);
          assert.ok(
            Math.abs(chest.follows(`slide${bay}`, `drawer${bay}`, out) - 0.5 * out) <= 1e-9,
          );
        }
      }
      chest.shifts("pull2", { drawer1: travel }, [0, 0, 0]);
      chest.refuses({ drawer1: travel + 0.001 }, { drawer3: -0.001 });
      chest.rejectsDrive({ slide1: 0.01 });
    });
});

test("stands a chest and a filing cabinet at their sizes", (): void => {
  readPart(AutoMovieArchetypeDrawerUnit.part(), (chest) => {
    chest.spans([-0.375, 0, -0.225], [0.375, 0.9, 0.267]);
    chest.stands("push", [0.375, 0.45, 0], [1, 0, 0]);
    chest.stands("top", [0, 0.9, 0], [0, 1, 0]);
    assert.ok(Math.abs(chest.weigh().mass - 35) <= 1e-9);
    assert.deepEqual(chest.sites(), ["pull1", "pull2", "pull3", "push", "top"]);
  });
  readPart(AutoMovieArchetypeDrawerUnit.part({ kind: "filingCabinet" }), (cabinet) => {
    cabinet.spans([-7.5 * INCH, 0, -12.5 * INCH], [7.5 * INCH, 52 * INCH, 12.5 * INCH + 0.042]);
    // Four bays of 13 in, each drawer out by 23.5 in.
    cabinet.stands("pull4", [0, 45.5 * INCH, 12.5 * INCH + 0.036]);
    cabinet.shifts("pull4", { drawer4: 23.5 * INCH }, [0, 0, 23.5 * INCH]);
    assert.ok(Math.abs(cabinet.weigh().mass - 50) <= 1e-9);
  });
});

test("keeps the names of the lower drawers when another is added", (): void =>
  readPart(AutoMovieArchetypeDrawerUnit.part({ drawers: 5, height: 1.2, mass: 45 }), (chest) => {
    for (const bay of [1, 2, 3, 4, 5]) {
      chest.stands(`pull${bay}`, [0, 0.24 * bay - 0.12, 0.261]);
      chest.shifts(`pull${bay}`, { [`drawer${bay}`]: 0.2 }, [0, 0, 0.2]);
    }
    chest.shifts("pull4", { drawer5: 0.2 }, [0, 0, 0]);
    assert.ok(Math.abs(chest.weigh().mass - 45) <= 1e-9);
  }));

test("binds the travel of a drawer to a length and refuses an angle", (): void => {
  const source = { type: "estimate", reason: "a room of the test" } as const;
  const pulled = (unit: "m" | "degrees") =>
    AutoMovieArchetypePart.use(AutoMovieArchetypeDrawerUnit.part({ travel: { dimension: "reach" } }), {
      draw: {
        family: "room",
        units: { reach: unit },
        bands: { reach: AutoMovieArchetypeDraw.value(unit, 0.3, source) },
      },
    });
  readPart(pulled("m"), (chest) => {
    chest.shifts("pull1", { drawer1: 0.3 }, [0, 0, 0.3]);
    chest.refuses({ drawer1: 0.301 });
  });
  refusePart(pulled("degrees"), /unit m, received degrees/);
});

test("refuses a drawer without room for its box", (): void =>
  // Ten bays of 6 cm leave no height between the 3 cm over and under each box.
  refusePart(AutoMovieArchetypeDrawerUnit.part({ drawers: 10, height: 0.6 }), /positive/));
