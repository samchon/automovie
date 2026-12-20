import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePalette } from "./AutoMovieArchetypePalette";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypePalette.test.ts",
  line: 10,
  column: 1,
} as const;

describe("AutoMovieArchetypePalette", (): void => {
  test("holds each kind from below within the held band at its -X edge, through its thickness", (): void => {
    for (const kind of AutoMovieArchetypePalette.KINDS) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypePalette.create({ location: LOCATION, kind }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const x = archetypeExtent(reader, "x");
      const y = archetypeExtent(reader, "y");
      const hold = publication.model.affordances.find(({ id }) => id === "hold");
      const face = publication.model.affordances.find(({ id }) => id === "face");
      assert.ok(hold !== undefined && face !== undefined);
      const free: number = face.width ?? 0;
      assert.ok(
        hold.frame.translation.x > x.low &&
          hold.frame.translation.x < x.high - free,
        `${kind} inside the held band`,
      );
      assert.ok(
        Math.abs(hold.frame.translation.y - y.low) <= 1e-12,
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
        Math.abs((hold.aperture ?? 0) - y.size) <= 1e-12,
        `${kind} through its thickness`,
      );
    }
  });

  test("leaves the held band free and offers the rest of the top as the working face", (): void => {
    for (const kind of AutoMovieArchetypePalette.KINDS) {
      const publication = requireArchetypeFixture(
        compiler.model.compile(
          AutoMovieArchetypePalette.create({ location: LOCATION, kind }),
        ),
      );
      const reader = requireArchetypeFixture(
        compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
      );
      const x = archetypeExtent(reader, "x");
      const face = publication.model.affordances.find(({ id }) => id === "face");
      assert.ok(face !== undefined);
      const width: number = face.width ?? 0;
      assert.ok(width > 0 && width < x.size, `${kind} the rest of the top`);
      assert.ok(
        Math.abs(face.frame.translation.x + width / 2 - x.high) <= 1e-12,
        `${kind} flush with the +X edge`,
      );
      assert.ok(
        Math.abs(face.frame.translation.y - archetypeExtent(reader, "y").high) <=
          1e-12,
        `${kind} on the top`,
      );
    }
  });
});
