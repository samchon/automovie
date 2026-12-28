import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PLAYGROUND_INPUTS } from "../../../executable/cases/internal/PLAYGROUND_INPUTS";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeSeesaw } from "./AutoMovieArchetypeSeesaw";

describe("AutoMovieArchetypeSeesaw", (): void => {
  for (const length of [2.8, 3.8]) {
    const inputs = { ...PLAYGROUND_INPUTS.seesaw, length };
    const part = AutoMovieArchetypeSeesaw.part(inputs);

    test(`lays the beam's middle on its pivot (length ${length})`, (): void => {
      const fixture = openPartFixture({ seesaw: part });
      try {
        assert.ok(Math.abs(fixture.weigh("seesaw").mass - inputs.mass) <= 1e-6);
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

    test(`preserves dual detail invariance (length ${length})`, (): void => {
      assertPartDetail(part, {
        ports: ["frontSeat", "rearSeat", "frontLeftGrip"],
        state: { beam: 10 },
        label: `seesaw-${length}`,
      });
    });
  }

  test("reports a beam on the ground, inside its post or with crossing handles", (): void => {
    const { seesaw } = PLAYGROUND_INPUTS;
    for (const [part, reason] of [
      [AutoMovieArchetypeSeesaw.part({ ...seesaw, pivot: seesaw.beamDepth / 4 }), /ground|pivot|positive/i],
      [AutoMovieArchetypeSeesaw.part({ ...seesaw, length: seesaw.postWidth / 2 }), /post|length|pivot/i],
      [AutoMovieArchetypeSeesaw.part({ ...seesaw, length: 2 * seesaw.seatDepth }), /pivot|sides|seat/i],
      [AutoMovieArchetypeSeesaw.part({ ...seesaw, gripOffset: 0.05 }), /post|grip|offset/i],
    ] as const) {
      refusePart(part, reason);
    }
  });
});
