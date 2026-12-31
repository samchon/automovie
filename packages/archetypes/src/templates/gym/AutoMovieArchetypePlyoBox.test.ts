import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePlyoBox } from "./AutoMovieArchetypePlyoBox";

const step = { height: 0.22, width: 1.1, depth: 0.4, massKg: 14, board: 0.03 } as const;
const { mass: plyoMass, ...plyoRest } = GYM_INPUTS.plyo;
const plyo = { ...plyoRest, massKg: plyoMass } as const;

describe("AutoMovieArchetypePlyoBox", (): void => {
  test("stands on the floor with its top site and higher inertia for thinner boards", (): void => {
    const parts = {
      thin: AutoMovieArchetypePlyoBox.part({ ...plyo, board: 0.012 }),
      thick: AutoMovieArchetypePlyoBox.part({ ...plyo, board: 0.1 }),
      step: AutoMovieArchetypePlyoBox.part(step),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [["thin", plyo], ["step", step]] as const) {
        const ext = fixture.extent(key);
        assertNear(ext.min.y, 0, `${key} floor`);
        assertNear(ext.max.y, params.height, `${key} height`);
        assertNear(ext.max.x - ext.min.x, params.width, `${key} width`);
        assertNear(ext.max.z - ext.min.z, params.depth, `${key} depth`);
        assertNear(fixture.port(key, "top").at[1], params.height, `${key} top`);
        assertNear(fixture.weigh(key).mass, params.massKg, `${key} mass`);
      }

      const trace = (id: string): number => {
        const props = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "properties" },
          ),
        )!;
        return props.inertia.xx + props.inertia.yy + props.inertia.zz;
      };
      assert.ok(trace("thin") > trace("thick"), "thinner boards put mass further out");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ thin: parts.thin, step: parts.step });
  });
});
