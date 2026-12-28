import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeOverheadBin } from "./AutoMovieArchetypeOverheadBin";

const REFERENCE = AutoMovieArchetypeOverheadBin.REFERENCE;

describe("AutoMovieArchetypeOverheadBin", (): void => {
  test("moves its latch with the door and travels by latchTravel", (): void => {
    readPart(AutoMovieArchetypeOverheadBin.part(REFERENCE), (bin) => {
      bin.shifts("latchFace", { latch: REFERENCE.latchTravel }, [0, 0, -REFERENCE.latchTravel]);
      bin.refuses({ latch: REFERENCE.latchTravel + 0.001 });
      const restY = bin.port("latchFace").at[1];
      const openY = bin.port("latchFace", { doorHinge: 90, latch: REFERENCE.latchTravel }).at[1];
      assert.ok(openY > restY + 0.1, "latch lifts with door");
    });
  });

  test("refuses non-positive wall thickness", (): void => {
    refusePart(
      AutoMovieArchetypeOverheadBin.part({
        ...REFERENCE,
        wall: 0,
      }),
      /positive/i,
    );
  });

  test("compiles with a custom latch catch release share from build", (): void => {
    readPart(
      AutoMovieArchetypeOverheadBin.part({
        ...REFERENCE,
        build: { release: 0.4 },
      }),
      (bin) => {
        assert.ok(bin.weigh().mass > 0);
        bin.port("latchFace", { latch: REFERENCE.latchTravel, doorHinge: 60 });
      },
    );
  });
});
