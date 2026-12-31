import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeResistanceBand } from "./AutoMovieArchetypeResistanceBand";

const { loop, mini, tube } = GYM_INPUTS.resistanceBand;

describe("AutoMovieArchetypeResistanceBand", (): void => {
  test("lays flat loops and handled tubes on the floor and stretches them cleanly", (): void => {
    const parts = {
      loop: AutoMovieArchetypeResistanceBand.part({
        kind: "loop",
        length: loop.length,
        stretch: loop.stretch,
        width: loop.width,
        thickness: loop.thickness,
        opening: loop.opening,
        massKg: loop.mass,
        pull: loop.pull,
      }),
      mini: AutoMovieArchetypeResistanceBand.part({
        kind: "loop",
        length: mini.length,
        stretch: mini.stretch,
        width: mini.width,
        thickness: mini.thickness,
        opening: mini.opening,
        massKg: mini.mass,
      }),
      tube: AutoMovieArchetypeResistanceBand.part({
        kind: "tube",
        length: tube.length,
        stretch: tube.stretch,
        diameter: tube.diameter,
        handleLength: tube.handleLength,
        handleDiameter: tube.handleDiameter,
        strap: tube.strap,
        massKg: tube.mass,
        pull: 180,
      }),
    };
    const fixture = openPartFixture(parts);
    try {
      for (const [key, params] of [["loop", loop], ["mini", mini]] as const) {
        assertNear(fixture.extent(key).min.y, 0, `${key} floor`);
        assertNear(fixture.port(key, "far").at[2] - fixture.port(key, "near").at[2], params.length, `${key} length`);
        assertNear(fixture.weigh(key).mass, params.mass, `${key} mass`);
        assert.equal(fixture.sites(key).filter((id) => id.endsWith("Loop")).length, params.opening === 0 ? 0 : 2);
      }

      const loopDrawn = parts.loop.uses.drawn;
      assert.ok(loopDrawn !== undefined && "type" in loopDrawn.part && loopDrawn.part.type === "assembly");
      const loopCoord = loopDrawn.part.rig?.coordinates?.[0];
      assert.equal(loopCoord?.coordinate.of, "stretch");
      assert.ok(loopCoord?.stiffness !== undefined);

      const miniDrawn = parts.mini.uses.drawn;
      assert.ok(miniDrawn !== undefined && "type" in miniDrawn.part && miniDrawn.part.type === "assembly");
      assert.equal(miniDrawn.part.rig?.coordinates, undefined);

      const tubeCoords = parts.tube.rig?.coordinates ?? [];
      assert.deepEqual(tubeCoords.map((entry) => entry.coordinate.of).sort(), ["leftStretch", "rightStretch"]);

      const restNear = fixture.port("loop", "near").at;
      const restFar = fixture.port("loop", "far").at;
      for (const drawn of [0.3, loop.stretch]) {
        assert.deepEqual(fixture.port("loop", "near", { stretch: drawn }).at, restNear);
        assertNear(fixture.port("loop", "far", { stretch: drawn }).at[2], restFar[2] + drawn, `stretch ${drawn}`);
      }
      assertNear(fixture.port("loop", "far", { aim: 90 }).at[1], restNear[1] + loop.length, "upright loop");

      const reach = tube.length / 2 + tube.strap;
      assertNear(fixture.port("tube", "leftGrip").at[0], reach, "left at rest");
      assertNear(fixture.port("tube", "rightGrip").at[0], -reach, "right at rest");
      assertNear(fixture.port("tube", "leftGrip", { leftStretch: 0.5 }).at[0], reach + 0.5, "left stretched");
      assertNear(fixture.port("tube", "rightGrip", { leftStretch: 0.5 }).at[0], -reach, "right stays");
      assertNear(fixture.weigh("tube").mass, tube.mass, "tube mass");
    } finally {
      fixture.close();
    }
    // The runs of the first band lie on each other, so its bends have no eyes.
    assertPartDualDetail(parts, undefined, { loop: ["nearLoop", "farLoop"] });
  });
});
