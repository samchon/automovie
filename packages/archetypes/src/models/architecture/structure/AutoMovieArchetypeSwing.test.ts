import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { SWING_INPUTS } from "../../../executable/cases/internal/SWING_INPUTS";
import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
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
  it("carries the seat and both chain grips to either limit under a fixed beam", () => {
    for (const detail of ["low", "high"] as const) {
      const swing = prepareArchetype(AutoMovieArchetypeSwing.create({ ...SWING_INPUTS, detail }));
      const pivot = swing.affordance("swing");
      assertNear(pivot.travel!, 90, "backward stop");
      assertNear(pivot.reverse!, 90, "forward stop");
      for (const angle of [-90, -30, 0, 30, 90]) {
        const state = { swing: [angle] };
        const radians = angle * Math.PI / 180;
        const c = Math.cos(radians);
        const s = Math.sin(radians);
        // The two-metre chains hang from 2.4 m. A grip is 0.6 m above the seat.
        for (const [name, x] of [["leftChain", 0.225], ["rightChain", -0.225]] as const) {
          const grip = swing.site(name, state);
          assertTriple([grip.x, grip.y, grip.z], [x, 2.4 - 1.4 * c, -1.4 * s], name, 1e-9);
          // The chain centre stays halfway between the axle and the top of the seat.
          for (const [axis, centre] of [["x", x], ["y", 2.4 - c], ["z", -s]] as const) {
            const link = archetypeExtent(swing.reader, axis, [`${name}Link`], state);
            assertNear((link.low + link.high) / 2, centre, `${name} link ${axis}`);
          }
        }
        const seat = swing.site("seat", state);
        assertTriple([seat.x, seat.y, seat.z],
          [0, 2.4 - 2 * c - 0.085 * s, -2 * s + 0.085 * c], "front edge", 1e-9);
        const beam = archetypeExtent(swing.reader, "y", ["beam"], state);
        assertNear(beam.low, 2.35, "fixed beam underside");
        assertNear(beam.high, 2.45, "fixed beam top");
      }
    }
  });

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
    for (const [change, reason, constraint] of [
      [{ clearance: 0.02 }, /clear|ground|clearance/i, "The seat hangs clear of the ground."],
      [{ clearance: 2.5 }, /below|pivot|clearance/i, "The seat hangs below its pivot."],
      [{ sideAllowance: 0.04 }, /posts|sideAllowance|between/i, "The seat and its chains hang between the posts."],
    ] as const) {
      const params = { ...SWING_INPUTS, ...change };
      const result = archetypeFamilyCompiler.model.compile(AutoMovieArchetypeSwing.create(params));
      assert.ok(!result.success && result.value, constraint);
      assert.ok(result.errors.some((error) => error.reason.includes(constraint)), JSON.stringify(result.errors));
      refusePart(AutoMovieArchetypeSwing.part(params), reason);
    }
  });
});
