import assert from "node:assert/strict";
import { afterAll, describe, it } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";

import { SWING_INPUTS } from "../../../executable/cases/internal/SWING_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";

import { AutoMovieArchetypeSwing } from "./AutoMovieArchetypeSwing";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

function assemble(params: Partial<AutoMovieArchetypeSwing.IParams>) {
  const measurements = { ...SWING_INPUTS, ...params };
  const frame = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeSwing.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeSwing.test.ts", line: 16, column: 5 },  ...measurements }),
  )).model;
  const seat = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeSwing.seat({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeSwing.test.ts", line: 19, column: 5 },  ...measurements }),
  )).model;
  assert.ok(Math.abs(frame.properties!.mass - measurements.mass) <= 1e-12);
  assert.ok(Math.abs(seat.properties!.mass - measurements.seatMass) <= 1e-12);
  for (const chain of seat.affordances.filter(({ kind }) => kind === "handle"))
    assert.equal(chain.aperture, measurements.chainDiameter);
  return seat.affordances;
}

describe("AutoMovieArchetypeSwing", (): void => {
  it("holds each chain the fixed grip above the seat the frame hangs", (): void => {
    for (const grip of [0.3, 0.75, 1.2]) {
      const seat = assemble({ grip });
      const sitting = seat.find((site) => site.id === "seat")!.frame.translation.y;
      for (const id of ["leftChain", "rightChain"] as const)
        assert.ok(
          Math.abs(seat.find((site) => site.id === id)!.frame.translation.y - sitting - grip) <
            1e-9,
          `${id} at grip ${grip}`,
        );
    }
  });

  it("hangs the seat below the pivot by the pivot less the clearance", (): void => {
    const seat = assemble({ pivot: 2.2, clearance: 0.4 });
    assert.ok(
      Math.abs(seat.find((site) => site.id === "seat")!.frame.translation.y + 1.8) < 1e-9,
    );
  });

  it("sizes the sitting surface by the fixed seat width and depth, the chains at its sides", (): void => {
    for (const [seatWidth, seatDepth] of [
      [0.3, 0.15],
      [0.5, 0.22],
    ] as const) {
      const seat = assemble({ seatWidth, seatDepth });
      assert.equal(seat.find((site) => site.id === "seat")!.width, seatWidth);
      assert.equal(seat.find((site) => site.id === "seat")!.depth, seatDepth);
      assert.ok(
        Math.abs(
          seat.find((site) => site.id === "leftChain")!.frame.translation.x -
            seat.find((site) => site.id === "rightChain")!.frame.translation.x -
            seatWidth,
        ) < 1e-9,
      );
    }
  });

  it("changes the compiled seat with each of clearance, seatDepth and grip", (): void => {
    const measure = (params: Partial<AutoMovieArchetypeSwing.IParams>): string =>
      JSON.stringify(assemble(params));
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

  it("reports a seat on the ground, over its pivot or too wide for its posts", (): void => {
    const location = { file: "src/models/architecture/structure/AutoMovieArchetypeSwing.test.ts", line: 75, column: 5 };
    for (const [change, reason] of [
      [{ clearance: 0.02 }, /clear of the ground/],
      [{ clearance: 2.5 }, /below its pivot/],
      [{ sideAllowance: 0.04 }, /between the posts/],
    ] as const) {
      const result = compiler.model.compile(
        AutoMovieArchetypeSwing.create({ location, ...SWING_INPUTS, ...change }),
      );
      const faults = requireDrawnFaults(result);
      assert.match(JSON.stringify(faults), reason);
    }
  });

  it("hangs the seat's chains at the frame's hangers", (): void => {
    const location = { file: "src/models/architecture/structure/AutoMovieArchetypeSwing.test.ts", line: 90, column: 5 };
    const { model } = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeSwing.create({ location, ...SWING_INPUTS }),
    ));
    for (const [id, side] of [["leftHanger", 1], ["rightHanger", -1]] as const) {
      const at = model.affordances.find((site) => site.id === id)!.frame.translation;
      assert.ok(Math.abs(at.x - (side * SWING_INPUTS.seatWidth) / 2) < 1e-9, id);
      assert.ok(Math.abs(at.y - SWING_INPUTS.pivot) < 1e-9, id);
    }
  });

  it("reports a seat that cannot hang below its chain grips", (): void => {
    for (const grip of [1.2, 1, 0.05]) {
      const inputs = { ...SWING_INPUTS, pivot: 1.5, clearance: 0.45, grip };
      for (const declaration of [
        AutoMovieArchetypeSwing.create({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeSwing.test.ts", line: 86, column: 9 },  ...inputs }),
        AutoMovieArchetypeSwing.seat({ location: { file: "src/models/architecture/structure/AutoMovieArchetypeSwing.test.ts", line: 87, column: 9 },  ...inputs }),
      ]) {
        const result = compiler.model.compile(declaration);
        const faults = requireDrawnFaults(result);
        // The frame states its rule, and the seat names the chain that ends inside the hold.
        assert.match(JSON.stringify(faults), /grip must|Chain reaches .* out of .*ChainLink/);
      }
    }
  });
});
