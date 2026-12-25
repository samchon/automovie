import { PAY_STATION_BUILD } from "../../../internal/cabinet-and-appliance/PAY_STATION_BUILD";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { MACHINE_INPUTS } from "../../../executable/cases/internal/MACHINE_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePayStation } from "./AutoMovieArchetypePayStation";

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= 1e-9,
    `${label}: ${got}, ${wanted} expected`,
  );
}

function build() {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePayStation.create(
        { mass: MACHINE_INPUTS.payStation.mass },
        5,
      ),
    ),
  );
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { model, reader };
}

test("raises the StradaPAL's 475 by 226 by 379 mm head on a 90 mm spacer over its 1488 mm body", (): void => {
  const { reader } = build();
  const body = archetypeExtent(reader, "y", ["cabinet"]);
  near(body.low, 0, "body on the floor");
  near(body.size, 1.488, "body height");
  const spacer = archetypeExtent(reader, "y", ["spacer"]);
  near(spacer.low, body.high, "spacer on the body");
  near(spacer.size, PAY_STATION_BUILD.spacer, "spacer height");
  const head = archetypeExtent(reader, "y", ["head"]);
  near(head.low, spacer.high, "head on the spacer");
  const top = ["head", "head-front"] as const;
  near(archetypeExtent(reader, "x", top).size, PAY_STATION_BUILD.head.width, "head width");
  near(head.size, PAY_STATION_BUILD.head.height, "head height");
  near(archetypeExtent(reader, "z", top).size, PAY_STATION_BUILD.head.depth, "head depth");
});

test("faces the body's front and side, not the head's", (): void => {
  const { model: station, reader } = build();
  const x = archetypeExtent(reader, "x", ["cabinet"]);
  const y = archetypeExtent(reader, "y", ["cabinet"]);
  const z = archetypeExtent(reader, "z", ["cabinet"]);
  const front = station.affordances.find(({ id }) => id === "front")!;
  near(front.frame.translation.x, (x.low + x.high) / 2, "front across");
  near(front.frame.translation.y, (y.low + y.high) / 2, "front up");
  near(front.frame.translation.z, z.high, "front on the body's face");
  near(front.width!, x.size, "front width");
  near(front.depth!, y.size, "front height");
  const side = station.affordances.find(({ id }) => id === "side")!.frame
    .translation;
  near(side.x, x.high, "side on the body's flank");
  near(side.y, (y.low + y.high) / 2, "side up");
  near(side.z, (z.low + z.high) / 2, "side along");
});
