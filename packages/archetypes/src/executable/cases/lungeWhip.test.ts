import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeLungeWhip } from "../../models/animals/equid/AutoMovieArchetypeLungeWhip";

describe("a lunge whip", (): void => {
  test("grips the handle's middle, reaches its shaft tip, unfolds its lash and accepts custom lengths", (): void => {
    const fixture = openPartFixture({
      stock: AutoMovieArchetypeLungeWhip.part(),
      own: AutoMovieArchetypeLungeWhip.part({
        shaft: 1.2,
        lash: 0.9,
        popper: 0.2,
        handle: 0.25,
        massKg: 0.18,
      }),
    });
    try {
      const stockExtent = fixture.extent("stock");
      assertNear(stockExtent.min.y, 0, "butt at origin");
      assert.deepEqual([...fixture.sites("stock")].sort(), ["grip", "tip"]);
      assertNear(fixture.port("stock", "tip").at[1], 1.8, "stock tip height");

      for (const control of ["lash", "lashEnd", "popper"] as const) {
        fixture.port("stock", "tip", { [control]: 0 });
        fixture.port("stock", "tip", { [control]: 180 });
        assert.throws(() => fixture.port("stock", "tip", { [control]: -1 }), `${control} min`);
        assert.throws(() => fixture.port("stock", "tip", { [control]: 181 }), `${control} max`);
      }

      assertNear(fixture.port("own", "tip").at[1], 1.2, "custom shaft tip");
      assertNear(fixture.weigh("own").mass, 0.18, "custom mass");
    } finally {
      fixture.close();
    }
  });
});
