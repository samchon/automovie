import { qclose, vclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STATIONERY_INPUTS } from "../../../executable/cases/internal/STATIONERY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePaper } from "./AutoMovieArchetypePaper";

describe("AutoMovieArchetypePaper", (): void => {
  test("keeps Michelin's folded footprint of 110 by 250 mm and the supplied mass, lying flat with its pinch on the far edge", (): void => {
    const fixture = openPartFixture({
      map: AutoMovieArchetypePaper.part({
        format: "foldedMap",
        thickness: STATIONERY_INPUTS.map.thickness,
        kg: 0.089,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "map" } as const;
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const grip = affordances.find((a) => a.id === "grip");
      assert.ok(grip !== undefined && grip.surface?.type === "line");
      const gripLen: number = Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x);
      const extent = fixture.extent("map");
      for (const [name, size, figure] of [
        ["width", extent.max.x - extent.min.x, 0.11],
        ["length", extent.max.z - extent.min.z, 0.25],
        ["thickness", extent.max.y - extent.min.y, 0.007],
        ["mass", fixture.weigh("map").mass, 0.089],
        ["on Y zero", extent.min.y, 0],
        ["the far edge", grip.frame.translation.z, extent.max.z],
        ["through the map", 2 * grip.surface.radius, 0.007],
        ["across the edge", gripLen, 0.11],
      ] as const)
        assert.ok(Math.abs(size - figure) <= 1e-12, `${name}: ${size} is not ${figure}`);
    } finally {
      fixture.close();
    }
  });

  test("lays a sheet's face flat on the sheet, its top toward model -Z", (): void => {
    const { width, length, thickness, mass } = STATIONERY_INPUTS.paper;
    const fixture = openPartFixture({
      sheet: AutoMovieArchetypePaper.part({ format: "sheet", width, length, thickness, kg: mass }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "sheet" } as const;
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const face = affordances.find((a) => a.id === "face");
      assert.ok(face !== undefined && face.surface?.type === "patch");
      const xs = face.surface.outline.map(({ x }) => x);
      const zs = face.surface.outline.map(({ z }) => z);
      assert.ok(Math.max(...xs) - Math.min(...xs) > 0 && Math.max(...zs) - Math.min(...zs) > 0);
      const out = AutoMovieGeometryQuaternion.rotateVector(
        face.frame.rotation,
        AutoMovieGeometryVector3.create(0, 1, 0),
      );
      const reading = AutoMovieGeometryQuaternion.rotateVector(
        face.frame.rotation,
        AutoMovieGeometryVector3.create(0, 0, -1),
      );
      assert.ok(Math.abs(out.y - 1) <= 1e-12 && Math.abs(reading.z + 1) <= 1e-12);
    } finally {
      fixture.close();
    }
  });

  test("puts a folded map's free edge across from its final crease", () => {
    for (const [panels, hinge, x] of [
      [2, "fold", -0.05], [3, "fold-2", 0.05], [4, "fold-3", -0.05], [5, "fold-4", 0.05],
    ] as const) {
      const { reader, site, affordance } = prepareArchetype(AutoMovieArchetypePaper.create({
        format: "foldedMap", panels, width: 0.1, length: 0.22, thickness: 0.006, mass: 0.08,
      }));
      assert.equal(affordance("face").rides, hinge);
      assert.equal(affordance("foldEdge").rides, hinge);
      assertNear(site("foldEdge").x, x, "free edge");
      assertNear(site("face").y, 0.006, "closed stack");
      const open = Object.fromEntries(
        ["fold", "fold-2", "fold-3", "fold-4"].slice(0, panels - 1).map((id) => [id, [180]]),
      );
      assertNear(archetypeExtent(reader, "x", undefined, open).size, panels * 0.1, "opened width");
    }
  });

  test("folds a map of an author's own size to and fro in as many layers as stated, its face on the last", (): void => {
    const fixture = openPartFixture({
      map: AutoMovieArchetypePaper.part({
        format: "foldedMap",
        panels: 4,
        width: 0.09,
        length: 0.2,
        thickness: 0.004,
        kg: 0.05,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "map" } as const;
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "joints" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      assert.ok(Math.abs(archetypeExtent(reader, "x").size - 0.09) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(reader, "z").size - 0.2) <= 1e-12);
      const creases = ["fold", "fold-2", "fold-3"].map((id) => {
        const found = joints.find((j) => j.id === id);
        assert.ok(found !== undefined, id);
        return found;
      });
      assert.deepEqual(
        creases.map(({ parts }) => parts.map((p) => p.split(":")[0]!)),
        [["panel1"], ["panel2"], ["panel3"]],
      );
      assert.deepEqual(
        creases.map(({ parent }) => parent),
        [null, "fold", "fold-2"],
      );
      const worldOf = new Map<string, IAutoMovieTransform>();
      for (const j of joints) {
        const parentWorld = j.parent !== null ? worldOf.get(j.parent) : undefined;
        worldOf.set(
          j.id,
          parentWorld !== undefined
            ? AutoMovieGeometryTransform.compose(parentWorld, j.rest)
            : j.rest,
        );
      }
      creases.forEach(({ id, axes }, index) => {
        assert.equal(axes[0]?.range?.[1], 180);
        const pos = worldOf.get(id)!.translation;
        assert.ok(Math.abs(pos.x - (index % 2 === 0 ? 0.045 : -0.045)) <= 1e-12, `crease ${index} at its own side`);
        assert.ok(Math.abs(pos.y - 0.001 * (index + 1)) <= 1e-12, `crease ${index} between its layers`);
      });
      assert.equal(affordances.find((a) => a.id === "face")!.rides, "fold-3");
      assert.equal(affordances.find((a) => a.id === "foldEdge")!.rides, "fold-3");
      const open = { fold: [180], "fold-2": [180], "fold-3": [180] };
      assert.ok(Math.abs(archetypeExtent(reader, "x", undefined, open).size - 0.36) <= 1e-9, "four panels in a row");
    } finally {
      fixture.close();
    }
  });

  test("prints a folded map's face on the panel its fold turns, keeping its place on the panel at any fold", (): void => {
    const fixture = openPartFixture({
      map: AutoMovieArchetypePaper.part({
        format: "foldedMap",
        thickness: STATIONERY_INPUTS.map.thickness,
        kg: STATIONERY_INPUTS.map.mass,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "map" } as const;
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "joints" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["pose"], sites: ["face"] }),
      );
      const fold = joints.find((j) => j.id === "fold")!;
      assert.equal(fold.kind, "hinge");
      assert.deepEqual(fold.parts.map((p) => p.split(":")[0]!), ["panel1"]);
      assert.equal(affordances.find((a) => a.id === "face")!.rides, "fold");
      const panelId: string = fold.parts[0]!;
      /** The face's frame in the panel's own frame. */
      function onPanel(degrees: number): { translation: IAutoMovieVector3; rotation: IAutoMovieQuaternion } {
        const posed = requireArchetypeFixture(reader.read({ type: "pose", state: { fold: [degrees] } }));
        const panel: IAutoMovieTransform | null | undefined = posed.parts.find(({ id }): boolean => id === panelId)?.transform;
        assert.ok(panel, "the panel is placed");
        const face = posed.affordances.find((a) => a.id === "face")!.frame;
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
      const posed90 = requireArchetypeFixture(reader.read({ type: "pose", state: { fold: [90] } }));
      assert.ok(
        !vclose(
          posed90.affordances.find((a) => a.id === "face")!.frame.translation,
          affordances.find((a) => a.id === "face")!.frame.translation,
          1e-6,
        ),
        "the fold moves the face",
      );
    } finally {
      fixture.close();
    }
  });
});
