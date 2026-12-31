import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeDoubleScull } from "./AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeScenicShip } from "./AutoMovieArchetypeScenicShip";

test("deck fittings support both sliding seats on rails of the stated gauge and length", () => {
  const place = { ...AutoMovieArchetypeDoubleScull.BUILD.place, seat: 0.04, railHigh: 0.03, railWide: 0.02, railsApart: 0.2 };
  const boat = AutoMovieArchetypeDoubleScull.part({ seatDepth: 0.26, slideTravel: 0.5, build: { place } });
  const fixture = openPartFixture({ boat });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("boat"));
    for (const [row, z] of [["stroke", -0.96], ["bow", 0.83]] as const) {
      const rails = scene.parts.filter(({ id }) => id.includes("body-" + row + "Rail"));
      assert.equal(rails.length, 2);
      const { min, max } = AutoMovieGeometryModel.restExtent(rails);
      assertTriple([min.x, min.y, min.z], [-0.11, 0.09, z - 0.13], row);
      assertTriple([max.x, max.y, max.z], [0.11, 0.12, z + 0.63], row);
      const seat = AutoMovieGeometryModel.restExtent(scene.parts.filter(({ id }) => id.endsWith(row + "Slide-seat")));
      assertNear(seat.min.y, max.y, "seat rests on rails");
      assertNear(seat.min.z, min.z, "seat starts at rail ends");
      const end = fixture.port("boat", row + "Seat", { [row + "Slide"]: 0.5 });
      assertTriple(end.at, [0, 0.16, max.z - 0.26], row + " at full slide");
    }
  } finally {
    fixture.close();
  }
  readPart(boat, (scull) => scull.refuses({ bowSlide: 0.501 }, { strokeSlide: 0.501 }));
});

test("deck fittings carry each lock on stays from the stated places of the gunwale", () => {
  const boat = (fore: number, aft: number, under: number) =>
    AutoMovieArchetypeDoubleScull.part({ build: { rigger: { ...AutoMovieArchetypeDoubleScull.BUILD.rigger, fore, aft, under } } });
  const fixture = openPartFixture({ short: boat(0.2, 0.25, 0.05), long: boat(0.3, 0.45, 0.07) });
  try {
    const middle = (id: string, stay: string) => {
      const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
      const { min, max } = AutoMovieGeometryModel.restExtent(scene.parts.filter((part) => part.id.includes(stay)));
      return [(min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2] as const;
    };
    for (const station of ["stroke", "bow"])
      for (const side of ["Left", "Right"])
        // The lock's end drops 20 mm and the gunwale's end moves along the shell.
        for (const [stay, along] of [["ForeStay", 0.1], ["HindStay", -0.2]] as const) {
          const name = station + side + stay;
          const [before, after] = [middle("short", name), middle("long", name)];
          assertTriple([after[0], after[1], after[2]],
            [before[0], before[1] - 0.01, before[2] + along / 2], name);
        }
    // The hands, blades and locks stay where the rowers row.
    for (const site of ["strokeLeftGrip", "strokeRightTip", "bowLeftTip", "bowRightGrip"])
      assert.deepEqual(fixture.port("long", site), fixture.port("short", site), site);
  } finally {
    fixture.close();
  }
});

test("deck fittings change the aft station and wheel spokes without moving the helmsman", () => {
  const ship = (spokes: number) => AutoMovieArchetypeScenicShip.part({
    kind: "squareSail",
    build: {
      helm: { ...AutoMovieArchetypeScenicShip.BUILD.helm, spokes },
      aftDeck: { ...AutoMovieArchetypeScenicShip.BUILD.aftDeck, behind: 0.29 },
    },
  });
  const fixture = openPartFixture({ standard: AutoMovieArchetypeScenicShip.part({ kind: "squareSail" }), fitted: ship(11) });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("fitted"));
    assert.equal(scene.parts.filter(({ id }) => id.includes("helmWheel-spoke")).length, 11);
    assertTriple(fixture.port("fitted", "aftTop").at, [0, 2.5, -0.29 * 44], "aft station");
    assert.deepEqual(fixture.port("fitted", "helm"), fixture.port("standard", "helm"));
    for (const helmWheel of [-270, 270])
      assert.deepEqual(fixture.port("fitted", "rudderEdge", { helmWheel }),
        fixture.port("standard", "rudderEdge", { helmWheel }));
  } finally {
    fixture.close();
  }
  refusePart(ship(2), /spokes/);
});
