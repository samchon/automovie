import type { IAutoMovieRigMaterial } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeFoamRoller } from "./AutoMovieArchetypeFoamRoller";

const { solid, bored } = GYM_INPUTS.foamRoller;

describe("AutoMovieArchetypeFoamRoller", (): void => {
  test("lays solid and bored rollers on the floor with grips and optional pressed compliance", (): void => {
    const pressed: IAutoMovieRigMaterial.IPressed = {
      area: 0.02,
      rows: [
        { force: 50, depth: 0.005 },
        { force: 200, depth: 0.015 },
      ],
      greatest: 0.025,
    };
    const parts = {
      solid: AutoMovieArchetypeFoamRoller.part({
        length: solid.length,
        diameter: solid.diameter,
        massKg: solid.mass,
      }),
      bored: AutoMovieArchetypeFoamRoller.part({
        length: bored.length,
        diameter: bored.diameter,
        bore: bored.bore,
        massKg: bored.mass,
        pressed,
      }),
    };
    assert.equal(parts.solid.rig?.materials, undefined);
    assert.deepEqual(parts.bored.rig?.materials, [{ id: "foam", pressed }]);

    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [["solid", solid], ["bored", bored]] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.max.x - ext.min.x, params.length, `${key} length`);
        assertNear(ext.min.y, 0, `${key} floor`);
        assertNear(fixture.port(key, "top").at[1], params.diameter, `${key} top`);
        assertNear(fixture.weigh(key).mass, params.mass, `${key} mass`);
      }
      assertNear(fixture.port("solid", "leftGrip").at[0], solid.length / 4, "left");
      assertNear(fixture.port("solid", "rightGrip").at[0], -solid.length / 4, "right");
    } finally {
      fixture.close();
    }
    assertPartDualDetail(parts);
  });
});
