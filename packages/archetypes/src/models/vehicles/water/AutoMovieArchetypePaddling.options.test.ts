import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCanoePaddle } from "./AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeKayak } from "./AutoMovieArchetypeKayak";
import { AutoMovieArchetypeKayakPaddle } from "./AutoMovieArchetypeKayakPaddle";

test("paddling seat and foot plates follow the keel and stop at the stated rail travel", () => {
  const kayak = AutoMovieArchetypeKayak.part({
    length: 4, beam: 0.8, depth: 0.36, draft: 0.16, coaming: 0.02, mass: 25,
    seatDepth: 0.4, seatAstern: 0.35, seatHeight: 0.1, footSpacing: 0.28, footHeight: 0.14,
    footAhead: 0.6, footTravel: 0.15, plateTilt: 60,
    build: { brace: { ...AutoMovieArchetypeKayak.BUILD.brace, thick: 0.04 } },
  });
  readPart(kayak, (boat) => {
    boat.spans([-0.4, -0.16, -2], [0.4, 0.21, 2]);
    boat.stands("seat", [0, -0.06, -0.15]);
    assertNear(boat.weigh().mass, 25, "hull");
    for (const [side, x] of [["left", 0.14], ["right", -0.14]] as const) {
      const slide = side + "FootSlide";
      for (const travel of [-0.15, 0, 0.15]) {
        const sole = boat.port(side + "Foot", { [slide]: travel });
        assertTriple(sole.at, [x, -0.01, 0.6 + travel - 0.01 * Math.sqrt(3)], side);
        assertTriple(sole.out, [0, 0.5, -Math.sqrt(3) / 2], side);
      }
      boat.refuses({ [slide]: -0.151 }, { [slide]: 0.151 });
    }
  });
});

test("paddling blade follows the stated outline from its shoulder to its tip", () => {
  const blade = (half: number, rise: number) => AutoMovieArchetypeCanoePaddle.part({
    bladeWidth: 0.2, bladeThickness: 0.008, bladeRidge: 0.01, build: {
      blade: {
        root: 0.75,
        shoulder: { along: 0.4, half, rise },
        round: { along: 0.8, half: 0.3, rise: 0.4 },
        tip: { half: 0.2, rise: 0.1 },
      },
    },
  });
  const fixture = openPartFixture({ broad: blade(0.5, 1), narrow: blade(0.4, 0.7) });
  try {
    for (const [id, half, ridge] of [["broad", 0.1, 0.01], ["narrow", 0.08, 0.007]] as const) {
      const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
      const { min, max } = AutoMovieGeometryModel.restExtent(
        scene.parts.filter((item) => item.id.includes("body-blade")),
      );
      assertTriple([min.z, max.z, max.y], [-half, half, ridge], id);
    }
  } finally {
    fixture.close();
  }
});

test("paddling grips span the stated shaft and crown while the ferrule shortens the free shaft", () => {
  const canoe = AutoMovieArchetypeCanoePaddle.part({
    length: 1.6, topGripDiameter: 0.04, topGripLength: 0.14, shaftDiameter: 0.032,
    gripLength: 0.16, bladeWidth: 0.22, bladeThickness: 0.009, bladeRidge: 0.012,
  });
  const kayak = AutoMovieArchetypeKayakPaddle.part({
    length: 2.2, bladeLength: 0.5, ferruleLength: 0.2, featherTurn: 45,
    shaftDiameter: 0.03, gripSpacing: 0.6, gripLength: 0.15, build: { ferrule: 1.4 },
  });
  const fixture = openPartFixture({ canoe, kayak });
  try {
    for (const [id, name, span, radius] of [
      ["canoe", "grip", 0.14, 0.02], ["canoe", "shaftGrip", 0.16, 0.016],
      ["kayak", "leftGrip", 0.15, 0.015], ["kayak", "rightGrip", 0.15, 0.015],
      ["kayak", "leftShaftGrip", 0.5, 0.015], ["kayak", "rightShaftGrip", 0.5, 0.015],
    ] as const) {
      const sites = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id }, { type: "affordances" },
      ));
      const surface = sites.find((site) => site.id === name)?.surface;
      assert.ok(surface?.type === "line", name);
      assert.equal(surface.points.length, 2);
      assertNear(surface.points[0]!.x, -span / 2, name);
      assertNear(surface.points[1]!.x, span / 2, name);
      assertNear(surface.radius ?? 0, radius, name);
    }
    assertTriple(fixture.port("canoe", "grip").at, [0.78, 0, 0], "top grip");
    const extent = (id: string, name: string) => {
      const scene = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
      return AutoMovieGeometryModel.restExtent(scene.parts.filter((item) => item.id.includes(name)));
    };
    const blade = extent("canoe", "body-blade");
    assertTriple([blade.min.y, blade.min.z, blade.max.z], [-0.009, -0.11, 0.11], "blade");
    const sleeve = extent("kayak", "body-ferrule");
    assertTriple([sleeve.min.x, sleeve.max.x, sleeve.max.y], [-0.1, 0.1, 0.021], "sleeve");
  } finally {
    fixture.close();
  }
  readPart(kayak, (paddle) => {
    paddle.stands("leftGrip", [0.3, 0, 0]);
    paddle.stands("rightGrip", [-0.3, 0, 0]);
    for (const turn of [-45, 45]) {
      const along = paddle.port("rightTip", { feather: turn }).along;
      assertTriple(along, [0, Math.sign(turn) * Math.SQRT1_2, Math.SQRT1_2], "blade edge");
    }
    paddle.refuses({ feather: -45.1 }, { feather: 45.1 });
  });
});
