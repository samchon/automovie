import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPieceColors } from "../../internal/test/archetypes/assertPieceColors";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeRowingMachine } from "./AutoMovieArchetypeRowingMachine";

test("sets both leg choices, fan, finish and joint travel on the public model", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [legs, inches, pounds] of [["standard", 14, 57], ["tall", 20, 68]] as const)
      for (const open of [true, false]) {
        const machine = AutoMovieArchetypeRowingMachine.part({
          ...AutoMovieArchetypeRowingMachine.REFERENCE, legs,
          fan: open ? { diameter: 0.36, thickness: 0.1 } : undefined,
          colors: { seat: "#328149", handle: "#192827", fan: "#ac2244" },
          seatTravel: 0.72, handleTravel: 0.98,
        });
        const product = readPartProducts(compiler, machine);
        assert.deepEqual(product.errors, []);
        assertNear(product.weight!.mass, pounds * 0.45359237, "leg assembly mass");
        const seat = product.sites!.find(({ id }) => id === "seat")!;
        assertNear(seat.frame.translation.y, inches * 0.0254, "seat height");
        const colors = Object.values(product.looks!).map(({ color }) => color);
        assert.ok(colors.includes("#328149") && colors.includes("#192827"));
        assert.equal(colors.includes("#ac2244"), open);
        assertPieceColors(product, {
          "seat/seat": "#328149",
          "handle/handle": "#192827",
        });
        const fanLooks = Object.entries(product.looks!).filter(([id]) => id.includes("fan/fan"));
        assert.equal(fanLooks.length > 0, open);
        for (const [, look] of fanLooks) assert.equal(look.color, open ? "#ac2244" : undefined);
        assert.equal(product.joints!.some(({ id }) => id === "fan"), open);
        for (const [name, limit] of [["seatTravel", 0.72], ["handleTravel", 0.98]] as const) {
          const joint = product.joints!.find(({ id }) => id === name)!;
          assert.deepEqual(joint.axes[0]!.range, [0, limit], name);
        }
      }
  } finally {
    compiler.close();
  }
});
