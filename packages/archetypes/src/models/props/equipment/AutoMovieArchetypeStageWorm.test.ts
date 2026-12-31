import { AutoMovieGeometryMeshRayQueryOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { OWN_LONG_TOOL_INPUTS } from "../../../executable/cases/internal/OWN_LONG_TOOL_INPUTS";
import { FIELD_IMPLEMENTS_WORM } from "../../../internal/hand-tool-geometry/FIELD_IMPLEMENTS_WORM";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { partMass } from "../../../internal/test/archetypes/partMass";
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
        const left = [...partsOf("iron:branchLeft"), ...partsOf("iron:branchLeftPoint")];
        const right = [...partsOf("iron:branchRight"), ...partsOf("iron:branchRightPoint")];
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

  test("the turned points start a quarter winding on opposite sides of the bore", () => {
    const build = { turns: 0.25, wound: 0.8, point: 1.5, tip: 0.08, taper: 0.4 };
    const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeStageWorm.create({ ...OWN_DIMS, mass: OWN_MASS, build }),
    ));
    const reader = requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const ids = (part: string) => publishedParts({ compiler: archetypeFamilyCompiler, publication }, part);
    const point = archetypeExtent(reader, "y", ids("branchLeftPoint"));
    assert.ok(Math.abs(point.low) < 1e-9);
    assert.ok(Math.abs(point.high - 0.0165) < 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "x", ids("branchLeftPoint")).size - 0.0044) < 1e-9);
    const left = archetypeExtent(reader, "z", ids("branchLeft"));
    const right = archetypeExtent(reader, "z", ids("branchRight"));
    assert.ok(left.low < -0.031 && left.high < 0.006);
    assert.ok(right.high > 0.031 && right.low > -0.006);
    assert.ok(Math.abs(partMass(publication, "staff") - (OWN_MASS - OWN_DIMS.ironMass)) < 1e-9);
    assert.ok(Math.abs(archetypeExtent(reader, "y").size - OWN_DIMS.length) < 1e-9);
    assert.deepEqual(publication.model.affordances.map(({ id }) => id).sort(), ["face", "grip"]);
  });

  test("the branch leaves the winding at the stated height and continues to the socket", () => {
    const fixture = openPartFixture({
      stock: AutoMovieArchetypeStageWorm.part({ ...OWN_DIMS, kg: OWN_MASS }),
      custom: AutoMovieArchetypeStageWorm.part({
        ...OWN_DIMS, kg: OWN_MASS,
        build: { turns: 0.25, wound: 0.8, point: 1.5, tip: 0.08, taper: 0.4 },
      }),
    });
    try {
      const branch = (id: string) => {
        const ref = { type: "reference", target: "part-model", id } as const;
        const scene = requireArchetypeFixture(fixture.compiler.model.product(ref, { type: "scene" }));
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const parts = scene.parts.map((part) => part.id)
          .filter((key) => key === "iron:branchLeft" || key.startsWith("iron:branchLeft:"));
        return { parts, reader };
      };
      const stock = branch("stock");
      const custom = branch("custom");
      assert.ok(stock.parts.length > custom.parts.length);
      assert.ok(archetypeExtent(stock.reader, "z", stock.parts).high > 0.026);
      const z = archetypeExtent(custom.reader, "z", custom.parts);
      assert.ok(z.low < -0.031 && z.high < 0.006);
      // The quarter turn ends 27 mm behind the axis at 80% of the 80 mm gap.
      const end = custom.parts.filter((part) =>
        archetypeExtent(custom.reader, "z", [part]).low < -0.031);
      assert.ok(end.length > 0);
      const heights = end.map((part) => archetypeExtent(custom.reader, "y", [part]));
      assert.ok(heights.some(({ high }) => Math.abs(high - 0.0695) < 1e-9));
      assert.ok(heights.some(({ high }) => Math.abs(high - 0.0855) < 1e-9));
    } finally {
      fixture.close();
    }
  });
});

test("spans both sides of the axis through a full winding and the extra quarter turn", () => {
  const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(
    AutoMovieArchetypeStageWorm.create({
      ...OWN_DIMS,
      mass: OWN_MASS,
      build: { turns: 1.25, wound: 0.8, point: 1.5, tip: 0.08, taper: 0.4 },
    }),
  ));
  const reader = requireArchetypeFixture(
    archetypeFamilyCompiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  for (const name of ["branchLeft", "branchRight"]) {
    const parts = publishedParts({ compiler: archetypeFamilyCompiler, publication }, name);
    const z = archetypeExtent(reader, "z", parts);
    assert.ok(z.low < -0.027 && z.high > 0.027);
    assert.ok(Math.abs(archetypeExtent(reader, "y", parts).high - 0.0855) < 1e-9);
  }
});
