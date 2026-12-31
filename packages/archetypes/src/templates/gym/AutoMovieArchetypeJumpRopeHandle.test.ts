import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeJumpRopeHandle } from "./AutoMovieArchetypeJumpRopeHandle";

describe("AutoMovieArchetypeJumpRopeHandle", (): void => {
  test("holds a hand along its length and the cord at its front tip", (): void => {
    const parts = {
      sr1: AutoMovieArchetypeJumpRopeHandle.part({ handle: "SR-1", massKg: 0.06 }),
      custom: AutoMovieArchetypeJumpRopeHandle.part({ length: 0.21, diameter: 0.03, massKg: 0.12 }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, length, diameter, mass] of [
        ["sr1", 0.17145, 0.022225, 0.06],
        ["custom", 0.21, 0.03, 0.12],
      ] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.max.z - ext.min.z, length, `${key} length`);
        assertNear(ext.max.x - ext.min.x, diameter, `${key} barrel`);
        assertNear(fixture.port(key, "grip").at[2], 0, `${key} grip middle`);
        assertNear(fixture.port(key, "cordMount").at[2], length / 2, `${key} cord tip`);
        assertNear(fixture.weigh(key).mass, mass, `${key} mass`);
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
