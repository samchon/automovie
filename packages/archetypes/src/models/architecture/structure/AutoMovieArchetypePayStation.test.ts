import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePayStation } from "./AutoMovieArchetypePayStation";

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

test("raises the StradaPAL's 475 by 226 by 379 mm head on a 90 mm spacer over its 1488 mm body", (): void => {
  const station = requireArchetypeFixture(AutoMovieArchetypePayStation.create({}, 5));
  const body = archetypeExtent(station, "y", ["cabinet"]);
  near(body.low, 0, "body on the floor");
  near(body.size, 1.488, "body height");
  const spacer = archetypeExtent(station, "y", ["spacer"]);
  near(spacer.low, body.high, "spacer on the body");
  near(spacer.size, 0.09, "spacer height");
  const head = archetypeExtent(station, "y", ["head"]);
  near(head.low, spacer.high, "head on the spacer");
  near(archetypeExtent(station, "x", ["head"]).size, 0.475, "head width");
  near(head.size, 0.226, "head height");
  near(archetypeExtent(station, "z", ["head"]).size, 0.379, "head depth");
});

test("faces the body's front and side, not the head's", (): void => {
  const station = requireArchetypeFixture(AutoMovieArchetypePayStation.create({}, 5));
  const x = archetypeExtent(station, "x", ["cabinet"]);
  const y = archetypeExtent(station, "y", ["cabinet"]);
  const z = archetypeExtent(station, "z", ["cabinet"]);
  const front = station.affordance("front");
  near(front.frame.translation.x, (x.low + x.high) / 2, "front across");
  near(front.frame.translation.y, (y.low + y.high) / 2, "front up");
  near(front.frame.translation.z, z.high, "front on the body's face");
  near(front.width!, x.size, "front width");
  near(front.depth!, y.size, "front height");
  const side = station.affordance("side").frame.translation;
  near(side.x, x.high, "side on the body's flank");
  near(side.y, (y.low + y.high) / 2, "side up");
  near(side.z, (z.low + z.high) / 2, "side along");
});
