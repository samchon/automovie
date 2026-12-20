import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { spanArchetypeParts } from "../../../executable/cases/internal/spanArchetypeParts";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePoolEdge } from "./AutoMovieArchetypePoolEdge";

/**
 * World Aquatics FR 2.3 to 2.7: the deck 0.3 m above the water, rest ledges
 * 1.2 m under it and 0.1 to 0.15 m wide, the platform's top 0.5 to 0.75 m
 * above the water, 0.5 m square and falling at most 10 degrees, backstroke
 * grips 0.3 to 0.6 m above the water.
 */
const PLATFORM = { kind: "startingPlatform", ledgeWidth: 0.12, platformHeight: 0.6, slope: 10, gripHeight: 0.35 } as const;
const FREEBOARD: number = 0.3;
const SIZE: number = 0.5;
const SLOPE: number = (10 * Math.PI) / 180;

/** The platform top's normal: up, tilted toward the water on `+Z`. */
const NORMAL: IAutoMovieVector3 = { x: 0, y: Math.cos(SLOPE), z: Math.sin(SLOPE) };

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

describe("AutoMovieArchetypePoolEdge", (): void => {
  test("sets the rest ledge 1.2 m under the water, standing its width out from the wall", (): void => {
    const edge = requireArchetypeFixture(AutoMovieArchetypePoolEdge.create({ kind: "deckEdge", ledgeWidth: 0.12 }, 1));
    near(archetypeExtent(edge, "y", ["rest-ledge"]).high, -FREEBOARD - 1.2, "ledge top");
    near(archetypeExtent(edge, "z", ["wall"]).high, 0, "wall face on the edge line");
    near(archetypeExtent(edge, "z", ["rest-ledge"]).high, 0.12, "ledge width out from the wall");
    near(edge.affordance("restLedge").frame.translation.z, 0.12, "rest ledge site on its outer edge");
  });

  test("gives a deck edge no platform and a starting platform its top, front and grip", (): void => {
    const deck = requireArchetypeFixture(AutoMovieArchetypePoolEdge.create({ kind: "deckEdge" }, 1));
    for (const id of ["platform", "front", "backstrokeGrip"])
      assert.ok(!deck.affordances.some((affordance) => affordance.id === id), `deck edge ${id}`);
    const block = requireArchetypeFixture(AutoMovieArchetypePoolEdge.create(PLATFORM, 1));
    for (const id of ["platform", "front", "backstrokeGrip"] as const) assert.equal(block.affordance(id).id, id);
  });

  test("puts the front edge on the sloped top half its size ahead of the centre, inside the wall's line", (): void => {
    const block = requireArchetypeFixture(AutoMovieArchetypePoolEdge.create(PLATFORM, 1));
    const platform: IAutoMovieVector3 = block.affordance("platform").frame.translation;
    near(platform.y, -FREEBOARD + 0.6, "top above the water at its middle");
    const front: IAutoMovieVector3 = block.affordance("front").frame.translation;
    const offset: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(front, platform);
    near(AutoMovieGeometryVector3.dot(offset, NORMAL), 0, "front on the top's plane");
    near(AutoMovieGeometryVector3.length(offset), SIZE / 2, "half the top ahead");
    assert.ok(front.y < platform.y, "the top falls toward the water");
    assert.ok(front.z <= 1e-12, "the front stays inside the wall's line");
    near(spanArchetypeParts(block, ["top"], NORMAL)[1], AutoMovieGeometryVector3.dot(platform, NORMAL), "platform site on the top's face");
  });

  test("seats the top on the pedestal: the pedestal's top middle meets the top's underside", (): void => {
    const block = requireArchetypeFixture(AutoMovieArchetypePoolEdge.create(PLATFORM, 1));
    const z = archetypeExtent(block, "z", ["pedestal"]);
    const seat: IAutoMovieVector3 = { x: 0, y: archetypeExtent(block, "y", ["pedestal"]).high, z: (z.low + z.high) / 2 };
    near(AutoMovieGeometryVector3.dot(seat, NORMAL), spanArchetypeParts(block, ["top"], NORMAL)[0], "pedestal under the top");
  });

  test("hangs the backstroke grip at its height above the water, not beyond the wall", (): void => {
    const block = requireArchetypeFixture(AutoMovieArchetypePoolEdge.create(PLATFORM, 1));
    near(block.affordance("backstrokeGrip").frame.translation.y, -FREEBOARD + 0.35, "grip height");
    assert.ok(archetypeExtent(block, "z", ["backstroke-grip"]).high <= 1e-12, "grip within the wall");
  });
});
