import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";

const INCH = AutoMovieArchetypeUnits.INCH;
const beaded = {
  cable: "specimen",
  handle: "specimen",
  stock: 2.1,
  handleLength: 0.12,
  gripDiameter: 0.028,
  cord: 0.009,
  massKg: 0.2,
} as const;

describe("AutoMovieArchetypeJumpRope", (): void => {
  test("lies straight on the floor or opens into a swinging loop about its handles", (): void => {
    const swing = { separation: 0.4, reach: 0.7 };
    const parts = {
      named: AutoMovieArchetypeJumpRope.part({ cable: "10ft", handle: "SR-1", massKg: 0.15 }),
      beaded: AutoMovieArchetypeJumpRope.part(beaded),
      looped: AutoMovieArchetypeJumpRope.part({ ...beaded, swing }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, stock, handleLength, mass] of [
        ["named", 120 * INCH, 6.75 * INCH, 0.15],
        ["beaded", beaded.stock, beaded.handleLength, beaded.massKg],
      ] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.max.x - ext.min.x, stock + 2 * handleLength, `${key} end to end`);
        assertNear(ext.min.y, 0, `${key} floor`);
        assertNear(fixture.port(key, "leftGrip").at[0], (stock + handleLength) / 2, `${key} left`);
        assertNear(fixture.port(key, "rightGrip").at[0], -(stock + handleLength) / 2, `${key} right`);
        assertNear(fixture.weigh(key).mass, mass, `${key} mass`);
        assert.ok(!fixture.sites(key).includes("cordTop"), `${key} straight has no cordTop`);
      }

      assertNear(fixture.port("looped", "cordTop").at[1], swing.reach + beaded.cord / 2, "loop top");
      assertNear(
        fixture.port("looped", "cordTop", { ropeTurn: 90 }).at[2],
        swing.reach + beaded.cord / 2,
        "quarter turn forward",
      );
      assertNear(
        fixture.port("looped", "leftGrip").at[0],
        (swing.separation + beaded.handleLength) / 2,
        "handle outward",
      );
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
