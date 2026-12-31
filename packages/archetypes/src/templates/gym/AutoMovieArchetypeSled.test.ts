import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeSled } from "./AutoMovieArchetypeSled";

const gym = GYM_INPUTS.sled;
const INCH = AutoMovieArchetypeUnits.INCH;
const POUND = AutoMovieArchetypeUnits.POUND;
/** The maker's two sleds. */
const SLICE = { length: 27.5 * INCH, width: 22.75 * INCH, height: 37.25 * INCH, mass: 65 * POUND } as const;
const ECHO_DOG = { length: 36.5 * INCH, width: 25 * INCH, height: 37.5 * INCH, mass: 87 * POUND } as const;
/** An author's own long, low sled on no maker's model. */
const own = {
  model: "specimen",
  spacing: 0.7,
  base: 0.06,
  hand: 0.15,
  pole: 0.05,
  poleMass: 3,
  length: 1.2,
  width: 0.85,
  height: 1.05,
  massKg: 48,
} as const satisfies AutoMovieArchetypeSled.IPartParams;

describe("AutoMovieArchetypeSled", (): void => {
  test("stands at named and authored sled sizes with poles and height overrides", (): void => {
    const parts = {
      slice: AutoMovieArchetypeSled.part({ ...gym, model: "Slice" }),
      echoDog: AutoMovieArchetypeSled.part({ ...gym, model: "Echo Dog" }),
      own: AutoMovieArchetypeSled.part(own),
      tall: AutoMovieArchetypeSled.part({ ...gym, model: "Slice", height: 1.2 }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params, size] of [
        ["slice", gym, SLICE],
        ["echoDog", gym, ECHO_DOG],
        ["own", own, { length: own.length, width: own.width, height: own.height, mass: own.massKg }],
      ] as const) {
        const extent = fixture.extent(key);
        assertNear(extent.min.z, 0, `${key} back edge at origin`);
        assertNear(extent.max.z - extent.min.z, size.length, `${key} length`);
        assertNear(extent.max.x - extent.min.x, size.width, `${key} width`);
        assertNear(extent.min.y, 0, `${key} floor`);
        assertNear(extent.max.y - extent.min.y, size.height, `${key} height`);
        assertNear(fixture.weigh(key).mass, size.mass, `${key} mass`);
        assertNear(fixture.port(key, "top").at[1], params.base, `${key} deck`);
        assertNear(fixture.port(key, "left").at[0], params.spacing / 2, `${key} left pole`);
        assertNear(fixture.port(key, "right").at[0], -params.spacing / 2, `${key} right pole`);
      }

      const tallExtent = fixture.extent("tall");
      assertNear(tallExtent.max.y - tallExtent.min.y, 1.2, "stated height");
      assertNear(fixture.weigh("tall").mass, SLICE.mass, "named sled mass");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ slice: parts.slice, echoDog: parts.echoDog, own: parts.own });
  });
});
