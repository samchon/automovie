import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { STATIONERY_INPUTS } from "../../../executable/cases/internal/STATIONERY_INPUTS";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";
import { qclose, vclose } from "@automovie/config";

import type { IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeSurface } from "../../../internal/test/archetypes/assertArchetypeSurface";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";

afterAll(() => compiler.close());

/** Michelin's folded footprint is 110 by 250 mm. */
const MICHELIN: string = "Michelin folded map";

describe("AutoMovieArchetypePaper", (): void => {
  test("retains the Michelin footprint and each supplied stack mass over 200 seeds, lying flat with its pinch on the far edge", (): void => {
    for (const mass of [0.089, 0.09]) {
      type Map = ReturnType<typeof map>;
      const map = (seed: number) => prepareStationery(AutoMovieArchetypePaper.create({ ...STATIONERY_INPUTS.map, format: "foldedMap", mass }, seed));
      assert.deepEqual(
        archetypeBandSweep.verify(
          [
            { name: "width", minimum: 0.11, maximum: 0.11, source: MICHELIN, drawn: (d): number => d.width!, measure: (folded: Map): number => archetypeExtent(folded.reader, "x").size },
            { name: "length", minimum: 0.25, maximum: 0.25, source: MICHELIN, drawn: (d): number => d.length!, measure: (folded: Map): number => archetypeExtent(folded.reader, "z").size },
            // The grip's aperture is the folded map's thickness, read at the pinch.
            { name: "thickness", minimum: 0.007, maximum: 0.007, source: "measured folded stack", drawn: (d): number => d.thickness!, measure: (folded: Map): number => stationerySite(folded.model, "grip").aperture ?? 0 },
            { name: "mass", minimum: mass, maximum: mass, source: "weighed test specimen", drawn: (d): number => d.mass!, measure: (folded: Map): number => folded.model.properties!.mass },
          ],
          {
            draw: (seed: number) =>
              requireArchetypeFixture(
                compiler.model.product(
                  AutoMovieArchetypePaper.create({ ...STATIONERY_INPUTS.map, format: "foldedMap", mass }, seed),
                  { type: "dimensions" },
                ),
              ),
            produce: map,
          },
        ),
        [],
      );
      for (const seed of [0, 1, 2]) {
        const folded: Map = map(seed);
        const grip = stationerySite(folded.model, "grip");
        const height = archetypeExtent(folded.reader, "y");
        assert.ok(Math.abs(archetypeExtent(folded.reader, "x").size - 0.11) <= 1e-9, `${seed} width`);
        assert.ok(Math.abs(archetypeExtent(folded.reader, "z").size - 0.25) <= 1e-9, `${seed} length`);
        assert.ok(Math.abs(folded.model.properties!.mass - mass) <= 1e-12, `${seed} mass`);
        assert.ok(Math.abs(height.low) <= 1e-12, `${seed} on Y zero`);
        assert.ok(Math.abs(grip.frame.translation.z - archetypeExtent(folded.reader, "z").high) <= 1e-9, `${seed} the far edge`);
        assert.ok(Math.abs((grip.aperture ?? 0) - height.size) <= 1e-9, `${seed} through the map`);
        assert.ok(Math.abs((grip.length ?? 0) - archetypeExtent(folded.reader, "x").size) <= 1e-9, `${seed} across the edge`);
      }
    }
  });

  test("lays a sheet's face flat on the sheet, its top toward model -Z", (): void => {
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(AutoMovieArchetypePaper.create({ ...STATIONERY_INPUTS.paper, format: "sheet" }, seed), "face", { x: 0, y: 0, z: -1 });
  });

  test("folds a map of an author's own size to and fro in as many layers as stated, its face on the last", (): void => {
    const map = prepareStationery(AutoMovieArchetypePaper.create({ format: "foldedMap", panels: 4, width: 0.09, length: 0.2, thickness: 0.004, mass: 0.05 }), true);
    assert.ok(Math.abs(archetypeExtent(map.reader, "x").size - 0.09) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(map.reader, "z").size - 0.2) <= 1e-12);
    const creases = ["fold", "fold-2", "fold-3"].map((id) => stationerySite(map.model, id));
    assert.deepEqual(creases.map(({ parts }) => parts), [["panel"], ["panel-2"], ["panel-3"]]);
    assert.deepEqual(creases.map(({ rides }) => rides ?? null), [null, "fold", "fold-2"]);
    creases.forEach(({ frame, travel }, index) => {
      assert.equal(travel, 180);
      assert.ok(Math.abs(frame.translation.x - (index % 2 === 0 ? 0.045 : -0.045)) <= 1e-12, `crease ${index} at its own side`);
      assert.ok(Math.abs(frame.translation.y - 0.001 * (index + 1)) <= 1e-12, `crease ${index} between its layers`);
    });
    assert.equal(stationerySite(map.model, "face").rides, "fold-3");
    assert.equal(stationerySite(map.model, "foldEdge").rides, "fold-3");
    const open = { fold: [180], "fold-2": [180], "fold-3": [180] };
    assert.ok(Math.abs(archetypeExtent(map.reader, "x", undefined, open).size - 0.36) <= 1e-9, "four panels in a row");
  });

  test("prints a folded map's face on the panel its fold turns, keeping its place on the panel at any fold", (): void => {
    const map = prepareStationery(AutoMovieArchetypePaper.create({ ...STATIONERY_INPUTS.map, format: "foldedMap" }, 1), true);
    const fold = stationerySite(map.model, "fold");
    assert.equal(fold.kind, "hinge");
    assert.deepEqual(fold.parts, ["panel"]);
    assert.equal(stationerySite(map.model, "face").rides, "fold");
    /** The face's frame in the panel's own frame. */
    function onPanel(degrees: number): { translation: IAutoMovieVector3; rotation: IAutoMovieQuaternion } {
      const posed = requireArchetypeFixture(map.reader.read({ type: "pose", state: { fold: [degrees] } }));
      const panel: IAutoMovieTransform | null | undefined = posed.parts.find(({ id }): boolean => id === "panel")?.transform;
      assert.ok(panel, "the panel is placed");
      const face = stationerySite(posed, "face").frame;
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
      !vclose(stationerySite(requireArchetypeFixture(map.reader.read({ type: "pose", state: { fold: [90] } })), "face").frame.translation, stationerySite(map.model, "face").frame.translation, 1e-6),
      "the fold moves the face",
    );
  });
});
