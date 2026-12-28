import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { FIELD_IMPLEMENTS_WORM } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_WORM";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageWorm } from "./AutoMovieArchetypeStageWorm";

const { kind: _kind, mass: OWN_MASS, ...OWN_DIMS } = OWN_LONG_TOOL_INPUTS.worm;

describe("AutoMovieArchetypeStageWorm", (): void => {
  test("shares the worm's weight among positive part masses", (): void => {
    const fixture = openPartFixture({ worm: AutoMovieArchetypeStageWorm.part({}) });
    try {
      const ref = { type: "reference", target: "part-model", id: "worm" } as const;
      const masses = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "masses" }),
      );
      const parts: [string, number][] = Object.entries(masses);
      assert.ok(parts.length > 0);
      for (const [id, mass] of parts) assert.ok(mass > 0, `${id}: ${mass}`);
      const whole: number = parts.reduce((sum, [, mass]) => sum + mass, 0);
      assert.ok(Math.abs(whole - fixture.weigh("worm").mass) <= 1e-12);
    } finally {
      fixture.close();
    }
  });

  test("winds two pointed branches round an open middle up to the neck", (): void => {
    const cases = [
      {
        params: {},
        size: {
          length: FIELD_IMPLEMENTS_WORM.length,
          ironLength: FIELD_IMPLEMENTS_WORM.iron,
          socketLength: FIELD_IMPLEMENTS_WORM.socket,
          coilDiameter: FIELD_IMPLEMENTS_WORM.circle,
          branchDiameter: FIELD_IMPLEMENTS_WORM.branchDiameter,
          shaftDiameter: FIELD_IMPLEMENTS_WORM.staff,
        },
      },
      { params: { ...OWN_DIMS, kg: OWN_MASS }, size: OWN_DIMS },
    ];
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(({ params }, i) => [`w${i}`, AutoMovieArchetypeStageWorm.part(params)]),
      ),
    );
    try {
      cases.forEach(({ size }, i) => {
        const ref = { type: "reference", target: "part-model", id: `w${i}` } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent", "mesh"], sites: [] }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const same = (actual: number, expected: number, label: string): void =>
          assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
        const left = partsOf("iron:branchLeft");
        const right = partsOf("iron:branchRight");
        assert.ok(left.length > 0 && left.length === right.length);
        const room: number = size.ironLength - size.socketLength;
        for (const parts of [left, right]) {
          assert.ok(archetypeExtent(reader, "y", parts).low <= 0.5 * size.branchDiameter + 1e-9);
          const top: number = archetypeExtent(reader, "y", parts).high;
          assert.ok(top >= room && top <= room + 0.5 * size.branchDiameter + 1e-9, "up into the neck");
        }
        const around = archetypeExtent(reader, "x", [...left, ...right]);
        assert.ok(around.size <= size.coilDiameter + 1e-9, "inside the exterior circle");
        assert.ok(around.size >= size.coilDiameter - size.branchDiameter, "as wide as it");
        const casters = [...left, ...right].map((part) =>
          AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(
            requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} })).mesh,
          ),
        );
        const hitsUp = (x: number): boolean =>
          casters.some((c) => c.nearestHit([x, -0.01, 0], [0, 1, 0], 0.8 * room + 0.01) !== null);
        assert.equal(hitsUp(0), false, "wadding enters the open middle");
        assert.equal(hitsUp(0.5 * (size.coilDiameter - size.branchDiameter)), true, "a branch winds past itself");
        same(archetypeExtent(reader, "y", partsOf("iron:socket")).size, size.socketLength, "the socket");
        same(archetypeExtent(reader, "y").high, size.length, "the length");
        same(archetypeExtent(reader, "x", partsOf("staff")).size, size.shaftDiameter, "the staff");
        const shaft = affordances.find((a) => a.id === "grip")!;
        assert.ok(shaft.surface?.type === "line");
        const shaftLen: number = Math.abs(shaft.surface.points[1]!.x - shaft.surface.points[0]!.x);
        same(shaftLen, size.length - size.ironLength, "the staff above the iron");
        same(affordances.find((a) => a.id === "face")!.frame.translation.y, 0, "the working end");
      });
    } finally {
      fixture.close();
    }
  });

  test("refuses non-positive worm sizes", (): void => {
    refusePart(
      AutoMovieArchetypeStageWorm.part({ ...OWN_DIMS, kg: 0 }),
      /mass|kg|positive|must/i,
    );
    refusePart(
      AutoMovieArchetypeStageWorm.part({ ...OWN_DIMS, socketLength: 0 }),
      /stations|height|positive|must/i,
    );
  });

  test("winds the branches to a custom build's turns and wound share", (): void => {
    const stock = AutoMovieArchetypeStageWorm.part({ ...OWN_DIMS, kg: OWN_MASS });
    const custom = AutoMovieArchetypeStageWorm.part({
      ...OWN_DIMS,
      kg: OWN_MASS,
      build: { turns: 1.25, wound: 0.8 },
    });
    const pointsOf = (part: typeof stock): number => {
      const iron = part.uses["iron"]?.part;
      assert.ok(iron && "uses" in iron);
      const leaf = iron.uses["branchLeft"]?.part;
      assert.ok(leaf && "element" in leaf && typeof leaf.element.shape === "object" && "type" in leaf.element.shape && leaf.element.shape.type === "path");
      return leaf.element.shape.points.length;
    };
    assert.ok(pointsOf(custom) > 4);
    assert.notEqual(pointsOf(custom), pointsOf(stock));
  });
});
