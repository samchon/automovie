import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeJumpPit } from "./AutoMovieArchetypeJumpPit";

describe("AutoMovieArchetypeJumpPit", (): void => {
  test("gives in the sand as it was measured, and in the board never", (): void => {
    const pressed = {
      area: 0.01,
      rows: [{ force: 400, depth: 0.03 }],
      greatest: 0.2,
    } as const;
    for (const given of [undefined, pressed]) {
      const pit = AutoMovieArchetypeJumpPit.part({
        kind: "longJump",
        pressed: given,
      });
      assert.deepEqual(
        pit.rig?.materials,
        [{ id: "sand", friction: 0.6, restitution: 0, ...(given !== undefined ? { pressed: given } : {}) }],
      );
      const fixture = openPartFixture({ pit });
      try {
        assert.ok(Math.abs(fixture.port("pit", "board").at[1]) <= 1e-12, "board flush");
        assert.ok(Math.abs(fixture.port("pit", "sand").at[1]) <= 1e-12, "sand flush");
      } finally {
        fixture.close();
      }
      assertPartDualDetail({ pit });
    }
  });
});
