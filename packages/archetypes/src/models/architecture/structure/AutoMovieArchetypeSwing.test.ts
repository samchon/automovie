import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { SWING_INPUTS } from "../../../executable/cases/internal/SWING_INPUTS";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSwing } from "./AutoMovieArchetypeSwing";

function inspectSwing(params: Partial<Record<keyof typeof SWING_INPUTS, number>>) {
  const measurements = { ...SWING_INPUTS, ...params };
  const fixture = openPartFixture({
    swing: AutoMovieArchetypeSwing.part(measurements),
  });
  try {
    assert.ok(Math.abs(fixture.weigh("swing").mass - measurements.mass) <= 1e-6);
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "swing" },
        { type: "affordances" },
      ),
    );
    const seat = affordances.find(({ id }) => id === "seat")!;
    const leftChain = fixture.port("swing", "leftChain").at;
    const rightChain = fixture.port("swing", "rightChain").at;
    const seatAt = fixture.port("swing", "seat").at;
    return {
      seat,
      seatAt,
      leftChain,
      rightChain,
      swungSeat: fixture.port("swing", "seat", { swing: 30 }).at,
    };
  } finally {
    fixture.close();
  }
}

describe("AutoMovieArchetypeSwing", (): void => {
  it("holds each chain the fixed grip above the seat", (): void => {
    for (const grip of [0.3, 0.75, 1.2]) {
      const { seatAt, leftChain, rightChain } = inspectSwing({ grip });
      assert.ok(Math.abs(leftChain[1] - seatAt[1] - grip) < 1e-6, `leftChain at grip ${grip}`);
      assert.ok(Math.abs(rightChain[1] - seatAt[1] - grip) < 1e-6, `rightChain at grip ${grip}`);
    }
  });

  it("hangs the seat below the pivot by the pivot less the clearance", (): void => {
    const { seatAt, swungSeat } = inspectSwing({ pivot: 2.2, clearance: 0.4 });
    assert.ok(Math.abs(seatAt[1] - 0.4) < 1e-6);
    assert.ok(swungSeat[1] > seatAt[1] + 0.1, "swinging 30 deg lifts the seat");
  });

  it("sizes the sitting surface by the fixed seat width and depth, the chains at its sides", (): void => {
    for (const [seatWidth, seatDepth] of [
      [0.3, 0.15],
      [0.5, 0.22],
    ] as const) {
      const { seat, leftChain, rightChain } = inspectSwing({ seatWidth, seatDepth });
      assert.equal(seat.width, seatWidth);
      assert.equal(seat.depth, seatDepth);
      assert.ok(Math.abs(leftChain[0] - rightChain[0] - seatWidth) < 1e-6);
    }
  });

  it("changes the compiled seat with each of clearance, seatDepth and grip", (): void => {
    const measure = (params: Partial<Record<keyof typeof SWING_INPUTS, number>>): string =>
      JSON.stringify(inspectSwing(params));
    for (const [name, low, high] of [
      ["clearance", 0.35, 0.45],
      ["seatDepth", 0.15, 0.22],
      ["grip", 0.3, 1.2],
    ] as const)
      assert.notEqual(measure({ [name]: low }), measure({ [name]: high }), name);
  });

  it("reports a seat on the ground, over its pivot or too wide for its posts", (): void => {
    for (const [change, reason] of [
      [{ clearance: 0.02 }, /clear|ground|clearance/i],
      [{ clearance: 2.5 }, /below|pivot|clearance/i],
      [{ sideAllowance: 0.04 }, /posts|sideAllowance|between/i],
    ] as const) {
      refusePart(AutoMovieArchetypeSwing.part({ ...SWING_INPUTS, ...change }), reason);
    }
  });
});
