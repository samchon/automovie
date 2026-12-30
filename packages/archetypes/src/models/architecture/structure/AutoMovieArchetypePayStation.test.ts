import assert from "node:assert/strict";
import { test } from "vitest";

import { MACHINE_INPUTS } from "../../../executable/cases/internal/MACHINE_INPUTS";
import { PAY_STATION_BUILD } from "../../../internal/cabinet-and-appliance/PAY_STATION_BUILD";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePayStation } from "./AutoMovieArchetypePayStation";

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= 1e-6,
    `${label}: ${got}, ${wanted} expected`,
  );
}

test("raises the StradaPAL's head on a 90 mm spacer over its 1488 mm body and faces the body's front and side", (): void => {
  for (const spacer of [0.05, 0.09]) {
    const station = prepareArchetype(AutoMovieArchetypePayStation.create({
      mass: MACHINE_INPUTS.payStation.mass, build: { spacer },
    }, 6));
    const head = archetypeExtent(station.reader, "y", ["head"]);
    near(head.low, 1.488 + spacer, "spacer below head");
    near(head.high, 1.488 + spacer + 0.226, "top of head");
    near(station.site("front").y, 0.744, "body front");
    near(station.site("side").y, 0.744, "body side");
    near(station.site("face").y, 1.488 + spacer + 0.113 + 0.045, "display above spacer");
  }
  const fixture = openPartFixture({
    station: AutoMovieArchetypePayStation.part({ mass: MACHINE_INPUTS.payStation.mass }),
  });
  try {
    const { min, max } = fixture.extent("station");
    near(min.y, 0, "body on the floor");
    const expectedHeight = 1.488 + PAY_STATION_BUILD.spacer + PAY_STATION_BUILD.head.height;
    near(max.y - min.y, expectedHeight, "total height");
    const affordances = requireArchetypeFixture(
      fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "station" },
        { type: "affordances" },
      ),
    );
    const front = affordances.find(({ id }) => id === "front")!;
    const frontAt = fixture.port("station", "front").at;
    near(frontAt[0], 0, "front across");
    near(frontAt[1], 1.488 / 2, "front up");
    near(front.depth!, 1.488, "front height");
    const sideAt = fixture.port("station", "side").at;
    near(sideAt[0], front.width! / 2, "side on the body's flank");
    near(sideAt[1], 1.488 / 2, "side up");
    near(sideAt[2], 0, "side along");
  } finally {
    fixture.close();
  }
});
