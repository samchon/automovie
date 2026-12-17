import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeSwing } from "./AutoMovieArchetypeSwing";

describe("AutoMovieArchetypeSwing", (): void => {
  it("holds each chain the fixed grip above the seat the frame hangs", (): void => {
    for (const grip of [0.3, 0.75, 1.2]) {
      const swing = AutoMovieArchetypeSwing.create({ grip }, 1);
      assert.ok(swing.success, `grip ${grip}`);
      const seat = AutoMovieArchetypeSwing.seat(swing.value);
      const sitting = seat.affordance("seat").frame.translation.y;
      for (const id of ["leftChain", "rightChain"] as const)
        assert.ok(
          Math.abs(seat.affordance(id).frame.translation.y - sitting - grip) <
            1e-9,
          `${id} at grip ${grip}`,
        );
    }
  });

  it("hangs the seat below the pivot by the pivot less the clearance", (): void => {
    const swing = AutoMovieArchetypeSwing.create(
      { pivot: 2.2, clearance: 0.4 },
      1,
    );
    assert.ok(swing.success);
    const seat = AutoMovieArchetypeSwing.seat(swing.value);
    assert.ok(
      Math.abs(seat.affordance("seat").frame.translation.y + 1.8) < 1e-9,
    );
  });

  it("sizes the sitting surface by the fixed seat width and depth, the chains at its sides", (): void => {
    for (const [seatWidth, seatDepth] of [
      [0.3, 0.15],
      [0.5, 0.22],
    ] as const) {
      const swing = AutoMovieArchetypeSwing.create({ seatWidth, seatDepth }, 1);
      assert.ok(swing.success);
      const seat = AutoMovieArchetypeSwing.seat(swing.value);
      assert.equal(seat.affordance("seat").width, seatWidth);
      assert.equal(seat.affordance("seat").depth, seatDepth);
      assert.ok(
        Math.abs(
          seat.affordance("leftChain").frame.translation.x -
            seat.affordance("rightChain").frame.translation.x -
            seatWidth,
        ) < 1e-9,
      );
    }
  });

  it("changes the compiled seat with each of clearance, seatDepth and grip", (): void => {
    const measure = (params: AutoMovieArchetypeSwing.IParams): string => {
      const swing = AutoMovieArchetypeSwing.create(params, 1);
      assert.ok(swing.success);
      return JSON.stringify(
        AutoMovieArchetypeSwing.seat(swing.value).affordances,
      );
    };
    for (const [name, low, high] of [
      ["clearance", 0.35, 0.45],
      ["seatDepth", 0.15, 0.22],
      ["grip", 0.3, 1.2],
    ] as const)
      assert.notEqual(
        measure({ [name]: low }),
        measure({ [name]: high }),
        name,
      );
  });

  it("refuses a seat that cannot hang below its chain grips", (): void => {
    assert.equal(
      AutoMovieArchetypeSwing.create({ pivot: 1.5, clearance: 0.45, grip: 1.2 })
        .success,
      false,
    );
  });
});
