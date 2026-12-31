import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSeesaw } from "./AutoMovieArchetypeSeesaw";

describe("AutoMovieArchetypeSeesaw", (): void => {
  for (const length of [2.8, 3.8]) {
    const part = AutoMovieArchetypeSeesaw.part({ length });

    test(`lays the beam's middle on its pivot (length ${length})`, (): void => {
      const fixture = openPartFixture({ seesaw: part });
      try {
        assert.ok(Math.abs(fixture.weigh("seesaw").mass - AutoMovieArchetypeSeesaw.REFERENCE.mass) <= 1e-6);
        const { min, max } = fixture.extent("seesaw");
        assert.ok(Math.abs(max.z - min.z - length) <= 1e-6);
        assert.ok(Math.abs(min.z + max.z) <= 1e-6);
      } finally {
        fixture.close();
      }
    });

    test(`seats a rider at each end, facing the pivot behind a handle (length ${length})`, (): void => {
      readPart(part, (seesaw) => {
        for (const [seat, handles, end] of [
          ["frontSeat", ["frontLeftGrip", "frontRightGrip"], 1],
          ["rearSeat", ["rearLeftGrip", "rearRightGrip"], -1],
        ] as const) {
          const at = seesaw.port(seat).at;
          assert.ok(end * at[2] > 0, `${seat} on its end`);
          for (const handle of handles) {
            const grip = seesaw.port(handle).at;
            assert.ok(end * grip[2] < end * at[2], `${handle} inboard of ${seat}`);
            assert.ok(grip[1] > at[1], `${handle} above ${seat}`);
          }
        }
      });
    });
  }

  test("stops each lower corner on the ground as the beam turns", (): void => {
    // At 30 degrees the end drops 0.75 m and half the thickness projects onto Y.
    const pivot = 0.75 + 0.05 * Math.sqrt(3);
    const part = AutoMovieArchetypeSeesaw.part({
      length: 3,
      beamDepth: 0.2,
      pivot,
      seatThickness: 0.04,
      seatDepth: 0.3,
    });
    const fixture = openPartFixture({ seesaw: part });
    try {
      const joints = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "seesaw" },
        { type: "joints" },
      ));
      const range = joints.find(({ id }) => id.endsWith("beam"))?.axes[0]?.range;
      assert.ok(range);
      for (const [seat, angle, expected] of [
        ["frontSeat", range[1], 30],
        ["rearSeat", range[0], -30],
      ] as const) {
        assert.ok(Math.abs(angle - expected) <= 1e-12, `${seat} contact at ${angle} degrees`);
        const position = fixture.port("seesaw", seat, { beam: angle }).at;
        assert.ok(Math.abs(position[1] - (pivot + 0.07 * Math.sqrt(3) - 0.6)) <= 1e-9);
      }
    } finally {
      fixture.close();
    }
    readPart(part, (seesaw) => seesaw.refuses({ beam: 30.01 }, { beam: -30.01 }));
  });

  test("reports a beam on the ground, inside its post or with crossing handles", (): void => {
    const ref = AutoMovieArchetypeSeesaw.REFERENCE;
    for (const [change, reason] of [
      [{ pivot: ref.beamDepth / 4 }, /ground|pivot|positive/i],
      [{ length: ref.postWidth / 2 }, /post|length|pivot/i],
      [{ length: 2 * ref.seatDepth }, /pivot|sides|seat/i],
      [{ gripOffset: 0.05 }, /post|grip|offset/i],
    ] as const) {
      refusePart(AutoMovieArchetypeSeesaw.part(change), reason);
    }
  });
});
