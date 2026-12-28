import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";

describe("AutoMovieArchetypeClipboard", (): void => {
  // Esselte's clipboards are 232 by 349 mm and 3 mm thick, and differ in weight.
  test.each([["56055", 0.168], ["604037", 0.19]] as const)(
    "has Esselte's sizes and lies flat, its pinch across the far edge and its face on top: %s",
    (model, mass): void => {
      const fixture = openPartFixture({ board: AutoMovieArchetypeClipboard.part({ model }) });
      try {
        const ref = { type: "reference", target: "part-model", id: "board" } as const;
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const boardParts = scene.parts
          .map(({ id }) => id)
          .filter((id) => id === "board" || id.startsWith("board:"));
        const grip = affordances.find((a) => a.id === "grip");
        const face = affordances.find((a) => a.id === "face");
        assert.ok(grip !== undefined && face !== undefined);
        assert.ok(grip.surface?.type === "line");
        const gripLength: number = Math.abs(
          grip.surface.points[1]!.x - grip.surface.points[0]!.x,
        );
        const height = archetypeExtent(reader, "y", boardParts);
        for (const [name, size, figure] of [
          ["width", archetypeExtent(reader, "x").size, 0.232],
          ["length", archetypeExtent(reader, "z").size, 0.349],
          ["thickness", height.size, 0.003],
          ["mass", fixture.weigh("board").mass, mass],
          ["on Y zero", archetypeExtent(reader, "y").low, 0],
          ["the far edge", grip.frame.translation.z, archetypeExtent(reader, "z").high],
          ["through the board", 2 * grip.surface.radius, 0.003],
          ["across the edge", gripLength, 0.232],
          ["the face on top", face.frame.translation.y, height.high],
        ] as const)
          assert.ok(Math.abs(size - figure) <= 1e-12, `${name}: ${size} is not ${figure}`);
      } finally {
        fixture.close();
      }
    },
  );

  test("applies authored board dimensions and refuses non-positive ones", (): void => {
    const fixture = openPartFixture({
      custom: AutoMovieArchetypeClipboard.part({
        model: "56055",
        width: 0.17,
        length: 0.23,
        thickness: 0.004,
        kg: 0.12,
      }),
    });
    try {
      const extent = fixture.extent("custom");
      assert.ok(Math.abs(extent.max.x - extent.min.x - 0.17) <= 1e-12);
      assert.ok(Math.abs(extent.max.z - extent.min.z - 0.23) <= 1e-12);
      assert.ok(Math.abs(fixture.weigh("custom").mass - 0.12) <= 1e-12);
    } finally {
      fixture.close();
    }
    refusePart(AutoMovieArchetypeClipboard.part({ width: 0 }), /positive|width|must be/i);
  });

  test("lays the face flat on the board, its top toward model -Z", (): void => {
    const fixture = openPartFixture({ board: AutoMovieArchetypeClipboard.part({ model: "56055" }) });
    try {
      const ref = { type: "reference", target: "part-model", id: "board" } as const;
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
      assert.ok(Math.abs(out.x) <= 1e-12 && Math.abs(out.y - 1) <= 1e-12 && Math.abs(out.z) <= 1e-12);
      assert.ok(Math.abs(reading.x) <= 1e-12 && Math.abs(reading.y) <= 1e-12 && Math.abs(reading.z + 1) <= 1e-12);
    } finally {
      fixture.close();
    }
  });
});
