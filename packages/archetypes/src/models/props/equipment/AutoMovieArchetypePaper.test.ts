import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { qclose, vclose } from "@automovie/config";

import type { IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeSurface } from "../../../internal/test/archetypes/assertArchetypeSurface";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";

/** Michelin's folded map: 110 by 250 mm, 7 mm thick, 89 to 90 g. */
const MICHELIN: string = "Michelin folded map";

describe("AutoMovieArchetypePaper", (): void => {
  test("draws a folded map inside Michelin's size and weight over 200 seeds, lying flat with its pinch on the far edge", (): void => {
    type Map = ReturnType<typeof map>;
    const map = (seed: number) => requireArchetypeFixture(AutoMovieArchetypePaper.create({ format: "foldedMap" }, seed));
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          { name: "width", minimum: 0.11, maximum: 0.11, source: MICHELIN, measure: (folded: Map): number => archetypeExtent(folded, "x").size },
          { name: "length", minimum: 0.25, maximum: 0.25, source: MICHELIN, measure: (folded: Map): number => archetypeExtent(folded, "z").size },
          // The grip's aperture is the folded map's thickness, read at the pinch.
          { name: "thickness", minimum: 0.007, maximum: 0.007, source: MICHELIN, measure: (folded: Map): number => folded.affordance("grip").aperture ?? 0 },
          { name: "mass", minimum: 0.089, maximum: 0.09, source: MICHELIN, measure: (folded: Map): number => folded.body.mass },
        ],
        map,
      ),
      [],
    );
    for (const seed of [0, 1, 2]) {
      const folded: Map = map(seed);
      const grip = folded.affordance("grip");
      const height = archetypeExtent(folded, "y");
      assert.ok(Math.abs(height.low) <= 1e-12, `${seed} on Y zero`);
      assert.ok(Math.abs(grip.frame.translation.z - archetypeExtent(folded, "z").high) <= 1e-9, `${seed} the far edge`);
      assert.ok(Math.abs((grip.aperture ?? 0) - height.size) <= 1e-9, `${seed} through the map`);
      assert.ok(Math.abs((grip.length ?? 0) - archetypeExtent(folded, "x").size) <= 1e-9, `${seed} across the edge`);
    }
  });

  test("lays a sheet's face flat on the sheet, its top toward model -Z", (): void => {
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(requireArchetypeFixture(AutoMovieArchetypePaper.create({ format: "sheet" }, seed)), "face", { x: 0, y: 0, z: -1 });
  });

  test("prints a folded map's face on the panel its fold turns, keeping its place on the panel at any fold", (): void => {
    const map = requireArchetypeFixture(AutoMovieArchetypePaper.create({ format: "foldedMap" }));
    const fold = map.affordance("fold");
    assert.equal(fold.kind, "hinge");
    assert.deepEqual(fold.parts, ["panel"]);
    assert.equal(map.affordance("face").rides, "fold");
    /** The face's frame in the panel's own frame. */
    function onPanel(degrees: number): { translation: IAutoMovieVector3; rotation: IAutoMovieQuaternion } {
      const posed = requireArchetypeFixture(map.articulate({ fold: degrees }));
      const panel: IAutoMovieTransform | null | undefined = posed.parts.find(({ id }): boolean => id === "panel")?.transform;
      assert.ok(panel, "the panel is placed");
      const face = posed.affordance("face").frame;
      const inverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(panel.rotation);
      return {
        translation: AutoMovieGeometryQuaternion.rotateVector(inverse, AutoMovieGeometryVector3.subtract(face.translation, panel.translation)),
        rotation: AutoMovieGeometryQuaternion.multiply(inverse, face.rotation),
      };
    }
    const rest = onPanel(0);
    for (const degrees of [45, 90, 180]) {
      const posed = onPanel(degrees);
      assert.ok(vclose(posed.translation, rest.translation, 1e-9), `${degrees} position`);
      assert.ok(qclose(posed.rotation, rest.rotation, 1e-9), `${degrees} reading frame`);
    }
    assert.ok(
      !vclose(requireArchetypeFixture(map.articulate({ fold: 90 })).affordance("face").frame.translation, map.affordance("face").frame.translation, 1e-6),
      "the fold moves the face",
    );
  });
});
