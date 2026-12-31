import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeDumbbell } from "./AutoMovieArchetypeDumbbell";

const SETS = [
  { id: "light", massKg: 4, handle: 0.11, diameter: 0.028, headDiameter: 0.09, headWidth: 0.045 },
  { id: "middle", massKg: 14, handle: 0.125, diameter: 0.032, headDiameter: 0.14, headWidth: 0.065 },
  { id: "heavy", massKg: 45, handle: 0.14, diameter: 0.035, headDiameter: 0.21, headWidth: 0.095 },
] as const;

describe("AutoMovieArchetypeDumbbell", (): void => {
  test("rests two equal heads on the floor at their stated diameter, width and mass", (): void => {
    const parts = Object.fromEntries(
      SETS.map(({ id, ...params }) => [id, AutoMovieArchetypeDumbbell.part(params)]),
    );
    const fixture = openPartFixture(parts);
    try {
      for (const params of SETS) {
        const ext = fixture.extent(params.id);
        assertNear(ext.min.y, 0, `${params.id} floor`);
        assertNear(ext.max.y, params.headDiameter, `${params.id} head diameter`);
        assertNear(ext.max.x - ext.min.x, params.handle + 2 * params.headWidth, `${params.id} total width`);
        assertNear(fixture.port(params.id, "grip").at[1], params.headDiameter / 2, `${params.id} grip height`);
        assertNear(fixture.weigh(params.id).mass, params.massKg, `${params.id} mass`);
      }
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
