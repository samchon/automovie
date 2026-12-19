import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

test("stands each Crane Merchant at its brochure's width, 1830 mm height and 813 mm depth, faced front and side", (): void => {
  for (const [model, width] of [
    ["Merchant 4", 0.895],
    ["Merchant 6", 1.18],
  ] as const) {
    const machine = requireArchetypeFixture(AutoMovieArchetypeVendingMachine.create({ model }, 2));
    const x = archetypeExtent(machine, "x");
    const y = archetypeExtent(machine, "y");
    const z = archetypeExtent(machine, "z");
    near(x.size, width, `${model} width`);
    near(y.low, 0, `${model} on the floor`);
    near(y.size, 1.83, `${model} height`);
    near(z.size, 0.813, `${model} depth`);
    const front = machine.affordance("front");
    near(front.frame.translation.z, z.high, `${model} front on the face`);
    near(front.width!, x.size, `${model} front width`);
    near(front.depth!, y.size, `${model} front height`);
    const side = machine.affordance("side");
    near(side.frame.translation.x, x.high, `${model} side on the flank`);
    near(side.width!, z.size, `${model} side width`);
    near(side.depth!, y.size, `${model} side height`);
  }
});
