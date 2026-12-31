import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTrafficCone } from "./AutoMovieArchetypeTrafficCone";

test("declares a 28 in traffic cone with top grasp site at its height", (): void => {
  readPart(AutoMovieArchetypeTrafficCone.part(), (cone) => {
    assert.ok(Math.abs(cone.weigh().mass - 7 * AutoMovieArchetypeUnits.POUND) <= 1e-6);
    assert.deepEqual(cone.sites(), ["top"]);
    assert.ok(Math.abs(cone.port("top").at[1] - 28 * AutoMovieArchetypeUnits.INCH) <= 1e-6);
  });
});

test("declares an 18 in cone and custom night collars", (): void => {
  readPart(
    AutoMovieArchetypeTrafficCone.part({
      model: "cone 18 in",
      collars: [],
    }),
    (cone) => {
      assert.ok(Math.abs(cone.weigh().mass - 1.4) <= 1e-6);
      assert.ok(Math.abs(cone.port("top").at[1] - 18 * AutoMovieArchetypeUnits.INCH) <= 1e-6);
    },
  );
  readPart(
    AutoMovieArchetypeTrafficCone.part({
      model: "cone 28 in",
      collars: AutoMovieArchetypeTrafficCone.NIGHT_COLLARS,
    }),
    (cone) => {
      assert.deepEqual(cone.sites(), ["top"]);
    },
  );
});

test("refuses a wall too thick for the tip opening or collars past the cone", (): void => {
  refusePart(
    AutoMovieArchetypeTrafficCone.part({
      source: "specimen",
      height: 0.7,
      baseHeight: 0.025,
      base: 0.34,
      foot: 0.24,
      tip: 0.04,
      wall: 0.025,
      mass: 2,
    }),
    /open|tip/i,
  );
  refusePart(
    AutoMovieArchetypeTrafficCone.part({
      model: "cone 28 in",
      collars: [{ below: 0.6, height: 0.2 }],
    }),
    /collar/i,
  );
});

test("keeps physical dimensions, sites and ports in high detail", (): void => {
  assertPartDetail(AutoMovieArchetypeTrafficCone.part(), {
    ports: ["top"],
    label: "traffic-cone",
  });
});
