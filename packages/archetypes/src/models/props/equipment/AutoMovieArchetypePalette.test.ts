import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePalette } from "./AutoMovieArchetypePalette";

describe("AutoMovieArchetypePalette", (): void => {
  test("holds each kind from below within the held band at its -X edge, through its thickness", (): void => {
    const fixture = openPartFixture(
      Object.fromEntries(
        AutoMovieArchetypePalette.KINDS.map((kind) => [
          kind,
          AutoMovieArchetypePalette.part({ kind }),
        ]),
      ),
    );
    try {
      for (const kind of AutoMovieArchetypePalette.KINDS) {
        const ref = { type: "reference", target: "part-model", id: kind } as const;
        const extent = fixture.extent(kind);
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const hold = affordances.find(({ id }) => id === "grip");
        const face = affordances.find(({ id }) => id === "face");
        assert.ok(
          hold !== undefined &&
            hold.surface?.type === "line" &&
            face !== undefined &&
            face.surface?.type === "patch",
        );
        const xs = face.surface.outline.map(({ x }) => x);
        const free: number = Math.max(...xs) - Math.min(...xs);
        assert.ok(
          hold.frame.translation.x > extent.min.x &&
            hold.frame.translation.x < extent.max.x - free,
          `${kind} inside the held band`,
        );
        assert.ok(
          Math.abs(hold.frame.translation.y - extent.min.y) <= 1e-12,
          `${kind} on the underside`,
        );
        assert.ok(
          Math.abs(
            AutoMovieGeometryQuaternion.rotateVector(hold.frame.rotation, {
              x: 0,
              y: 1,
              z: 0,
            }).y + 1,
          ) <= 1e-12,
          `${kind} from below`,
        );
        assert.ok(
          Math.abs(2 * hold.surface.radius - (extent.max.y - extent.min.y)) <= 1e-12,
          `${kind} through its thickness`,
        );
      }
    } finally {
      fixture.close();
    }
  });

  test("leaves the held band free and offers the rest of the top as the working face", (): void => {
    const fixture = openPartFixture(
      Object.fromEntries(
        AutoMovieArchetypePalette.KINDS.map((kind) => [
          kind,
          AutoMovieArchetypePalette.part({ kind }),
        ]),
      ),
    );
    try {
      for (const kind of AutoMovieArchetypePalette.KINDS) {
        const ref = { type: "reference", target: "part-model", id: kind } as const;
        const extent = fixture.extent(kind);
        const xSize: number = extent.max.x - extent.min.x;
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const face = affordances.find(({ id }) => id === "face");
        assert.ok(face !== undefined && face.surface?.type === "patch");
        const xs = face.surface.outline.map(({ x }) => x);
        const width: number = Math.max(...xs) - Math.min(...xs);
        assert.ok(width > 0 && width < xSize, `${kind} the rest of the top`);
        assert.ok(
          Math.abs(face.frame.translation.x + width / 2 - extent.max.x) <= 1e-12,
          `${kind} flush with the +X edge`,
        );
        assert.ok(
          Math.abs(face.frame.translation.y - extent.max.y) <= 1e-12,
          `${kind} on the top`,
        );
      }
    } finally {
      fixture.close();
    }
  });
});
