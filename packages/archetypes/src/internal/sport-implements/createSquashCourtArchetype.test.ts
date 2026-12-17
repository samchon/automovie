import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createSquashCourtArchetype } from "./createSquashCourtArchetype";

/** The World Squash Federation's singles court, metres: floor 9.75 by 6.4, front-wall out line 4.57, back-wall out line 2.13, tin 0.48, short line 5.44 from the front wall. */
const LENGTH: number = 9.75;
const WIDTH: number = 6.4;
const FRONT: number = 4.57;
const BACK: number = 2.13;
const TIN: number = 0.48;
const SHORT: number = 5.44;

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-12, `${label}: ${actual}, ${expected} expected`);
}

describe("createSquashCourtArchetype", (): void => {
  test("encloses the 9.75 by 6.4 m floor between the walls' inner faces", (): void => {
    const court = requireArchetypeFixture(createSquashCourtArchetype({}, 1));
    near(archetypeExtent(court, "z", ["frontWall"]).low - archetypeExtent(court, "z", ["backWall"]).high, LENGTH, "length");
    near(archetypeExtent(court, "x", ["rightWall"]).low - archetypeExtent(court, "x", ["leftWall"]).high, WIDTH, "width");
  });

  test("raises the front wall to its out line and the back wall to its own", (): void => {
    const court = requireArchetypeFixture(createSquashCourtArchetype({}, 1));
    near(archetypeExtent(court, "y", ["frontWall"]).high, FRONT, "front out line");
    near(archetypeExtent(court, "y", ["backWall"]).high, BACK, "back out line");
    near(court.affordance("front").frame.translation.z, archetypeExtent(court, "z", ["frontWall"]).low, "front face");
  });

  test("falls each side wall from the front wall's out line to the back wall's", (): void => {
    const court = requireArchetypeFixture(createSquashCourtArchetype({}, 1));
    for (const wall of ["leftWall", "rightWall"]) {
      near(archetypeExtent(court, "y", [wall]).high, FRONT, `${wall} front`);
      near(archetypeExtent(court, "z", [wall]).size, LENGTH, `${wall} runs the court's length`);
      near(archetypeExtent(court, "y", [wall]).low, 0, `${wall} on the floor`);
    }
  });

  test("tops the tin 48 cm above the floor across the front wall", (): void => {
    const court = requireArchetypeFixture(createSquashCourtArchetype({}, 1));
    near(archetypeExtent(court, "y", ["tin"]).high, TIN, "tin height");
    near(archetypeExtent(court, "x", ["tin"]).size, WIDTH, "tin width");
    near(archetypeExtent(court, "z", ["tin"]).high, archetypeExtent(court, "z", ["frontWall"]).low, "tin on the front wall");
    near(court.affordance("tin").frame.translation.y, TIN, "tin socket");
  });

  test("puts the T on the short line, 5.44 m from the front wall, at the court's middle", (): void => {
    const t = requireArchetypeFixture(createSquashCourtArchetype({}, 1)).affordance("t").frame.translation;
    near(LENGTH / 2 - t.z, SHORT, "short line");
    assert.equal(t.x, 0);
    assert.equal(t.y, 0);
  });
});
