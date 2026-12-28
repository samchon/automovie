import assert from "node:assert/strict";
import { test } from "vitest";

import { MACHINE_INPUTS } from "../../../executable/cases/internal/MACHINE_INPUTS";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeVendingMachine } from "./AutoMovieArchetypeVendingMachine";

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= 1e-6,
    `${label}: ${got}, ${wanted} expected`,
  );
}

test("stands each Crane Merchant at its brochure's width, 1830 mm height and 813 mm depth, faced front and side", (): void => {
  for (const [model, width] of [
    ["Merchant 4", 0.895],
    ["Merchant 6", 1.18],
  ] as const) {
    const fixture = openPartFixture({
      machine: AutoMovieArchetypeVendingMachine.part({
        model,
        mass: MACHINE_INPUTS.vendingMachine.mass,
      }),
    });
    try {
      const { min, max } = fixture.extent("machine");
      near(max.x - min.x, width, `${model} width`);
      near(min.y, 0, `${model} on the floor`);
      near(max.y - min.y, 1.83, `${model} height`);
      near(max.z - min.z, 0.813, `${model} depth`);
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "machine" },
          { type: "affordances" },
        ),
      );
      const front = affordances.find(({ id }) => id === "front")!;
      near(fixture.port("machine", "front").at[2], max.z, `${model} front on the face`);
      near(front.width!, max.x - min.x, `${model} front width`);
      near(front.depth!, max.y - min.y, `${model} front height`);
      const side = affordances.find(({ id }) => id === "side")!;
      near(fixture.port("machine", "side").at[0], max.x, `${model} side on the flank`);
      near(side.width!, max.z - min.z, `${model} side width`);
      near(side.depth!, max.y - min.y, `${model} side height`);
    } finally {
      fixture.close();
    }
  }
});
