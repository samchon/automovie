import {
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeStagePrimingWire } from "./AutoMovieArchetypeStagePrimingWire";

/**
 * The 1862 Ordnance Manual, p. 134: iron wire 0.175 in through, a 2 in ring, a
 * field gun's 8 in stem, a garrison gun's 14 in stem weighing 0.08 lb.
 */
const INCH: number = AutoMovieArchetypeUnits.INCH;
const WIRE: number = 0.175 * INCH;
const RING: number = 2 * INCH;
const LENGTH = (stem: number): number => stem + Math.PI * (RING - WIRE);
const FIELD_MASS: number =
  (0.08 * AutoMovieArchetypeUnits.POUND * LENGTH(8 * INCH)) / LENGTH(14 * INCH);

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  assert.ok(
    AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12,
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("AutoMovieArchetypeStagePrimingWire", (): void => {
  test("weighs the authored field wire mass", (): void => {
    const fixture = openPartFixture({
      wire: AutoMovieArchetypeStagePrimingWire.part({ kg: FIELD_MASS }),
    });
    try {
      assert.ok(
        Math.abs(fixture.weigh("wire").mass - FIELD_MASS) <= 1e-15,
        `${fixture.weigh("wire").mass} is not ${FIELD_MASS}`,
      );
    } finally {
      fixture.close();
    }
  });

  test("runs the stem from the ring's top to the 10 in point, both of the iron wire", (): void => {
    const fixture = openPartFixture({
      wire: AutoMovieArchetypeStagePrimingWire.part({ kg: FIELD_MASS }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "wire" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const ring = archetypeExtent(reader, "y", partsOf("ring"));
      const stem = archetypeExtent(reader, "y", partsOf("stem"));
      assert.ok(Math.abs(stem.low - ring.high) <= 1e-12, "the stem from the ring's top");
      assert.ok(Math.abs(stem.size - 8 * INCH) <= 1e-12, "the field gun's 8 in stem");
      assert.ok(Math.abs(archetypeExtent(reader, "x", partsOf("ring")).size - WIRE) <= 1e-12, "the ring's wire");
    } finally {
      fixture.close();
    }
  });

  test("sharpens the stem and takes a garrison gun's longer wire", (): void => {
    const cases = [
      { length: 10 * INCH, wire: WIRE, ring: RING, pointLength: 0.015, own: {} },
      {
        length: 16 * INCH,
        wire: 0.2 * INCH,
        ring: 2.5 * INCH,
        pointLength: INCH,
        own: { length: 16 * INCH, wire: 0.2 * INCH, ring: 2.5 * INCH, pointLength: INCH },
      },
    ];
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(({ own }, i) => [
          `w${i}`,
          AutoMovieArchetypeStagePrimingWire.part({ kg: FIELD_MASS, ...own }),
        ]),
      ),
    );
    try {
      cases.forEach(({ length, wire, pointLength }, i) => {
        const ref = { type: "reference", target: "part-model", id: `w${i}` } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["mesh"], sites: [] }),
        );
        const stemParts = scene.parts
          .map(({ id }) => id)
          .filter((id) => id === "stem" || id.startsWith("stem:"));
        const casters = stemParts.map((part) =>
          AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(
            requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} })).mesh,
          ),
        );
        const hitsAcross = (below: number, z: number): boolean => {
          const y: number = length - below;
          return casters.some((c) => c.nearestHit([-0.02, y, z], [1, 0, 0], 0.04) !== null);
        };
        const off: number = 0.3 * wire;
        assert.equal(hitsAcross(1.5 * pointLength, off), true, "the full wire");
        assert.equal(hitsAcross(0.1 * pointLength, off), false, "the point is thinner");
        assert.equal(hitsAcross(0.1 * pointLength, 0), true, "and runs up the middle");
      });
    } finally {
      fixture.close();
    }
    refusePart(
      AutoMovieArchetypeStagePrimingWire.part({ kg: FIELD_MASS, length: 2 * INCH }),
      /stations|height|positive|must/i,
    );
  });

  test("pinches the ring at its middle in a precision grip and points the face out of the stem's tip", (): void => {
    const fixture = openPartFixture({
      wire: AutoMovieArchetypeStagePrimingWire.part({ kg: FIELD_MASS }),
    });
    try {
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "wire" },
          { type: "affordances" },
        ),
      );
      const grip = affordances.find(({ id }) => id === "grip");
      const face = affordances.find(({ id }) => id === "face");
      assert.ok(grip !== undefined && grip.surface?.type === "line" && face !== undefined);
      near(grip.frame.translation, { x: 0, y: RING / 2, z: 0 }, "the ring's middle");
      near(
        AutoMovieGeometryQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }),
        { x: 1, y: 0, z: 0 },
        "taken from the side",
      );
      const gripLen: number = Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x);
      assert.ok(Math.abs(gripLen - RING) <= 1e-12, "across the ring");
      near(face.frame.translation, { x: 0, y: 10 * INCH, z: 0 }, "the point");
    } finally {
      fixture.close();
    }
  });
});
