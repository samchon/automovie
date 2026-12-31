import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

test("a changed hub and wheel expose both sides of the seat and the tyre shoulders", () => {
  const sizes = { radius: 0.36, width: 0.22, pilotLength: 0.03, seatThickness: 0.03, shoulder: 0.02 };
  readPart(AutoMovieArchetypeWheelService.partHub({ ...sizes, carrierLength: 0.16, carrierDrop: 0.12, flangeThickness: 0.06 }), (hub) => {
    assertTriple(hub.port("liftMount").at, [-0.14, 0.24, 0], "carrier underside");
    assertTriple(hub.port("mount").at, [0, 0.36, 0], "hub axis");
    assertTriple(hub.port("fastenerMount").at, [0.03, 0.36, 0], "pilot end");
  });
  readPart(AutoMovieArchetypeWheelService.partWheel(sizes), (wheel) => {
    assertTriple(wheel.port("fastenerSeat").at, [0.03, 0.36, 0], "seat");
    assertTriple(wheel.port("leftGrip").at, [0.2, 0.36, 0.36], "left shoulder");
    assertTriple(wheel.port("rightGrip").at, [0.2, 0.36, -0.36], "right shoulder");
  });
});

test("the fastener head and wrench leave the stated hand clearance", () => {
  const sizes = { clampThickness: 0.014, fastenerHead: 0.026, width: 0.21, barStandoff: 0.06, gripPlace: 0.17 };
  readPart(AutoMovieArchetypeWheelService.partFastener(sizes), (bolt) => {
    for (const turn of [0, 90, 360])
      assertTriple(bolt.port("drive", { turn }).at, [0.04, 0, 0], "drive face");
  });
  readPart(AutoMovieArchetypeWheelService.partWrench(sizes), (wrench) => {
    // The 25 mm pilot and 40 mm head are inboard of the drive face.
    assertTriple(wrench.port("grip").at, [0.21 + 0.06 - 0.025 - 0.04, 0.17, 0], "hand");
    assertTriple(wrench.port("drive").at, [0, 0, 0], "socket");
  });
});

test("the saddle of a service jack follows crank pitch through the upper stop", () => {
  const jack = AutoMovieArchetypeWheelService.partJack({ jackRise: 0.04, jackLift: 0.06, crankReach: 0.13, mass: 4 });
  readPart(jack, (lift) => {
    assertNear(lift.weigh().mass, 4, "jack mass");
    assertNear(lift.port("grip").at[0], 0.13, "crank reach");
    for (const turn of [0, 90, 270, 540]) {
      assertNear(lift.follows("lift", "turn", turn), turn / 9000, "rack");
      assertNear(lift.port("mount", { turn }).at[1], 0.22 + turn / 9000, "saddle");
    }
    lift.refuses({ turn: -1 }, { turn: 541 });
    lift.rejectsDrive({ lift: 0.02 });
  });
});

test("each service component keeps its weight and seats under a replacement drawing", () => {
  for (const [make, solid, port, mass] of [
    [AutoMovieArchetypeWheelService.partHub, "body-carrier", "fastenerMount", 13],
    [AutoMovieArchetypeWheelService.partWheel, "body-seat", "fastenerSeat", 20],
    [AutoMovieArchetypeWheelService.partFastener, "turn-head", "drive", 0.3],
    [AutoMovieArchetypeWheelService.partWrench, "body-back", "grip", 1.7],
    [AutoMovieArchetypeWheelService.partJack, "body-foot", "mount", 4],
  ] as const) {
    const replacement = make({ mass, drawings: {
      [solid]: { type: "bevel", width: 0.04, height: 0.02, depth: 0.04, inset: 0.002 },
    } });
    const fixture = openPartFixture({
      stock: { part: make({ mass }), detail: "high" },
      custom: { part: replacement, detail: "high" },
      low: { part: replacement, detail: "low" },
    });
    try {
      const geometry = (id: string) => {
        const ref = { target: "part-model", id } as const;
        const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
        const item = scene.parts.find((p) => p.id.includes(solid));
        assert.ok(item, solid);
        return item.geometry;
      };
      assert.notDeepEqual(geometry("custom"), geometry("stock"), solid);
      assert.notDeepEqual(geometry("custom"), geometry("low"), solid);
      assertNear(fixture.weigh("custom").mass, mass, solid);
      for (const id of ["stock", "low"]) {
        assert.deepEqual(fixture.weigh("custom"), fixture.weigh(id));
        assert.deepEqual(fixture.port("custom", port), fixture.port(id, port));
      }
    } finally {
      fixture.close();
    }
  }
});
