import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRailCarriage } from "./rail/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "./rail/AutoMovieArchetypeRailPlatform";
import { AutoMovieArchetypeBoat } from "./water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoe } from "./water/AutoMovieArchetypeCanoe";
import { AutoMovieArchetypePullingBoat } from "./water/AutoMovieArchetypePullingBoat";
import { AutoMovieArchetypeRowboat } from "./water/AutoMovieArchetypeRowboat";

for (const detail of ["low", "high"] as const) {
  test(`the ${detail} platform keeps its painted boundary when the edge strip widens`, () => {
    const size = { vehicleWidth: 3, gap: 0.06, depth: 2, length: 8, height: 0.8, density: 2250 };
    const fixture = openPartFixture({
      narrow: { part: AutoMovieArchetypeRailPlatform.part({ ...size, strip: 0.2 }), detail },
      wide: { part: AutoMovieArchetypeRailPlatform.part({ ...size, strip: 0.4 }), detail },
      carriage: { part: AutoMovieArchetypeRailCarriage.partPlatform({ ...size, strip: 0.4 }), detail },
    });
    try {
      const paint: (string | null | undefined)[] = [];
      for (const [id, joint] of [["narrow", 1.76], ["wide", 1.96], ["carriage", 1.96]] as const) {
        const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
        const colors = new Map(scene.materials.map((m) => [m.id, m.baseColor.hex]));
        for (const [piece, start, end] of [["strip", 1.56, joint], ["deck", joint, 3.56]] as const) {
          const part = scene.parts.find((p) => p.id.endsWith("body-" + piece));
          assert.ok(part, piece);
          const bounds = AutoMovieGeometryModel.restExtent([part]);
          assertTriple([bounds.min.x, bounds.max.x, bounds.max.y], [start, end, 0.8], piece);
          paint.push(colors.get(part.material ?? ""));
        }
        const edge = fixture.port(id, "platformEdge");
        assertTriple(edge.at, [1.56, 0.8, 0], id);
        assertTriple(edge.along, [0, 0, 1], id);
        assertTriple(fixture.port(id, "platform").at, [2.56, 0.8, 0], id);
        assertNear(fixture.weigh(id).mass, 28800, id);
      }
      assert.notEqual(AutoMovieArchetypeRailPlatform.COLORS.strip, AutoMovieArchetypeRailPlatform.COLORS.deck);
      const pair = [AutoMovieArchetypeRailPlatform.COLORS.strip, AutoMovieArchetypeRailPlatform.COLORS.deck];
      assert.deepEqual(paint, [...pair, ...pair, ...pair]);
    } finally {
      fixture.close();
    }
  });
}

test("the boat families retain their own stations when the shared hull is resized", () => {
  const launch = {
    length: 6, beam: 1.8, depth: 0.7, draft: 0.25, mass: 640, transomWidth: 0.6,
    thwarts: 3, thwartRoom: 0.8, thwartBelow: 0.2, oarLength: 3, oarInboard: 0.7,
    bladeLength: 0.5, bladeWidth: 0.12, oarSweep: 50,
  };
  const canoe = { length: 5, beam: 1, draft: 0.1, depth: 0.4, endHeight: 0.6 };
  const skiff = { model: "thamesSkiff", oars: "none" } as const;
  const fixture = openPartFixture({
    launch: AutoMovieArchetypePullingBoat.part(launch), sweeps: AutoMovieArchetypeBoat.part({ ...launch, kind: "launch" }),
    canoe: AutoMovieArchetypeCanoe.part(canoe), paddles: AutoMovieArchetypeBoat.part({ ...canoe, kind: "canoe" }),
    skiff: AutoMovieArchetypeRowboat.part(skiff), unrowed: AutoMovieArchetypeBoat.part({ ...skiff, kind: "rowboat" }),
  });
  try {
    for (const [named, direct, halfBeam] of [
      ["launch", "sweeps", 0.9], ["canoe", "paddles", 0.5], ["skiff", "unrowed", 0.635],
    ] as const) {
      assert.deepEqual(fixture.sites(named), fixture.sites(direct));
      assert.deepEqual(fixture.weigh(named), fixture.weigh(direct));
      assertNear(fixture.port(named, "gunwale").at[0], halfBeam, named);
      for (const port of ["bow", "stern", "gunwale", "thwart0", "thwart1"])
        assert.deepEqual(fixture.port(named, port), fixture.port(direct, port), port);
    }
    for (const turn of [-50, -25, 0, 25, 50]) {
      const state = { leftOarlock1: turn };
      const tip = fixture.port("launch", "leftTip1", state);
      assert.deepEqual(tip, fixture.port("sweeps", "leftTip1", state));
      assertNear(tip.out[2] / Math.hypot(tip.out[0], tip.out[2]), Math.sin(turn * Math.PI / 180), "sweep");
      for (const port of ["leftTip0", "leftTip2", "rightTip1"])
        assert.deepEqual(fixture.port("launch", port, state), fixture.port("launch", port), port);
    }
  } finally {
    fixture.close();
  }
});
