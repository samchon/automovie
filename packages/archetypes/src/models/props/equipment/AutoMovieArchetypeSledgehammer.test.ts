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
import { AutoMovieArchetypeSledgehammer } from "./AutoMovieArchetypeSledgehammer";

/** Shagbark hickory's 800 kg/m^3 dried (The Wood Database), the handle's least wood. */
const HICKORY: number = 800;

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

describe("AutoMovieArchetypeSledgehammer", (): void => {
  test("weighs the handle at least a hickory bar of its own volume and refuses an impossible total mass", (): void => {
    const cases = [
      [0.85, 0.18, 3.6, 4.8],
      [0.9, 0.2, 4.5, 5.5],
      [0.95, 0.22, 5.4, 6.6],
    ] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        cases.map(([length, head, headMass, kg], i) => [
          `s${i}`,
          AutoMovieArchetypeSledgehammer.part({
            kind: "sledgehammer",
            length,
            head,
            headMass,
            kg,
          }),
        ]),
      ),
    );
    try {
      cases.forEach(([length, head, headMass, mass], i) => {
        const id = `s${i}`;
        const ref = { type: "reference", target: "part-model", id } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const masses = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "masses" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id: pid }) => pid).filter((pid) => pid === name || pid.startsWith(`${name}:`));
        const massOf = (name: string): number =>
          partsOf(name).reduce((sum, pid) => sum + (masses[pid] ?? 0), 0);
        assert.ok(Math.abs(archetypeExtent(reader, "y").high - length) <= 1e-12);
        assert.ok(Math.abs(archetypeExtent(reader, "z", partsOf("head")).size - head) <= 1e-12);
        assert.ok(Math.abs(massOf("head") - headMass) <= 1e-12);
        assert.ok(Math.abs(fixture.weigh(id).mass - mass) <= 1e-12);
        const handle = {
          x: archetypeExtent(reader, "x", partsOf("handle")),
          y: archetypeExtent(reader, "y", partsOf("handle")),
        };
        const least: number =
          HICKORY * Math.PI * (handle.x.size / 2) ** 2 * handle.y.size;
        assert.ok(
          massOf("handle") >= least - 1e-12,
          `${length}: ${massOf("handle")} under ${least}`,
        );
      });
    } finally {
      fixture.close();
    }
    refusePart(
      AutoMovieArchetypeSledgehammer.part({
        kind: "sledgehammer",
        length: 0.9,
        head: 0.2,
        headMass: 4.5,
        kg: 4.0,
      }),
      /mass|kg|positive|exceed|must/i,
    );
  });

  test("strikes with the head's whole +Z face at its middle and holds the handle above the head in two hands", (): void => {
    const fixture = openPartFixture({
      sledge: AutoMovieArchetypeSledgehammer.part({
        kind: "sledgehammer",
        length: 0.9,
        head: 0.2,
        headMass: 3.5,
        kg: 4.5,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "sledge" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const head = {
        x: archetypeExtent(reader, "x", partsOf("head")),
        y: archetypeExtent(reader, "y", partsOf("head")),
        z: archetypeExtent(reader, "z", partsOf("head")),
      };
      const face = affordances.find(({ id }) => id === "face");
      const shaft = affordances.find(({ id }) => id === "grip");
      assert.ok(
        face !== undefined &&
          face.surface?.type === "patch" &&
          shaft !== undefined &&
          shaft.surface?.type === "line",
      );
      near(
        face.frame.translation,
        { x: 0, y: (head.y.low + head.y.high) / 2, z: head.z.high },
        "the striking face's middle",
      );
      assert.ok(Math.abs(head.z.size - 0.2) <= 1e-12, "the given head");
      near(
        AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }),
        { x: 0, y: 0, z: 1 },
        "out along +Z",
      );
      near(
        AutoMovieGeometryQuaternion.rotateVector(face.frame.rotation, { x: 1, y: 0, z: 0 }),
        { x: 0, y: 1, z: 0 },
        "+X up",
      );
      const zs = face.surface.outline.map(({ z }) => z);
      assert.ok(Math.abs(Math.max(...zs) - Math.min(...zs) - head.x.size) <= 1e-12, "across the whole face");
      near(
        shaft.frame.translation,
        { x: 0, y: (head.y.high + 0.9) / 2, z: 0 },
        "the handle's middle",
      );
      const shaftLen: number = Math.abs(shaft.surface.points[1]!.x - shaft.surface.points[0]!.x);
      assert.ok(Math.abs(shaftLen - (0.9 - head.y.high)) <= 1e-12, "the handle above the head");
      assert.ok(
        Math.abs(2 * shaft.surface.radius - archetypeExtent(reader, "x", partsOf("handle")).size) <= 1e-12,
        "round the handle",
      );
    } finally {
      fixture.close();
    }
  });

  test("draws a pickaxe's pick head striking with a point narrower than the head at its forward end", (): void => {
    const fixture = openPartFixture({
      pick: AutoMovieArchetypeSledgehammer.part({
        kind: "pickaxe",
        length: 0.9,
        headMass: 3.5,
        kg: 4.5,
      }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "pick" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const headParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "head" || id.startsWith("head:"));
      const head = {
        x: archetypeExtent(reader, "x", headParts),
        z: archetypeExtent(reader, "z", headParts),
      };
      const face = affordances.find(({ id }) => id === "face");
      assert.ok(face !== undefined && face.surface?.type === "patch");
      const headHeight: number = 0.08;
      const droop: number = 0.42 * headHeight;
      near(
        face.frame.translation,
        { x: 0, y: headHeight / 2 - droop, z: head.z.high },
        "the point, below the middle of the eye",
      );
      const zs = face.surface.outline.map(({ z }) => z);
      assert.ok(Math.max(...zs) - Math.min(...zs) < head.x.size, "a point narrower than the head");
    } finally {
      fixture.close();
    }
  });

  test("bends a pick of the author's sizes down from its eye to a point and a chisel", (): void => {
    const specs = [
      { head: 0.56, headWidth: 0.04, headHeight: 0.08, droop: 0.42 * 0.08, own: {} },
      {
        head: 0.7,
        headWidth: 0.05,
        headHeight: 0.07,
        droop: 0.02,
        own: {
          head: 0.7,
          headWidth: 0.05,
          headHeight: 0.07,
          droop: 0.02,
          handleDiameter: 0.032,
        },
      },
    ];
    const fixture = openPartFixture(
      Object.fromEntries(
        specs.map(({ own }, i) => [
          `p${i}`,
          AutoMovieArchetypeSledgehammer.part({
            kind: "pickaxe",
            length: 0.9,
            headMass: 3.2,
            kg: 4.2,
            ...own,
          }),
        ]),
      ),
    );
    try {
      specs.forEach(({ head: headLen, headWidth, headHeight }, i) => {
        const ref = { type: "reference", target: "part-model", id: `p${i}` } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent", "mesh"], sites: [] }),
        );
        const headParts = scene.parts
          .map(({ id }) => id)
          .filter((id) => id === "head" || id.startsWith("head:"));
        const span = archetypeExtent(reader, "z", headParts);
        assert.ok(Math.abs(span.size - headLen) <= 1e-9);
        assert.ok(Math.abs(archetypeExtent(reader, "y").low) <= 1e-9, "it stands on its eye");
        const casters = headParts.map((part) =>
          AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(
            requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} })).mesh,
          ),
        );
        const hitsSegment = (from: IAutoMovieVector3, to: IAutoMovieVector3): boolean => {
          const diff = AutoMovieGeometryVector3.subtract(to, from);
          const dist: number = AutoMovieGeometryVector3.length(diff);
          const dir = AutoMovieGeometryVector3.scale(diff, 1 / dist);
          return casters.some(
            (caster) =>
              caster.nearestHit([from.x, from.y, from.z], [dir.x, dir.y, dir.z], dist) !== null,
          );
        };
        const nearZ: number = 0.49 * headLen;
        const wide: number = 0.4 * headWidth;
        assert.ok(hitsSegment({ x: 0, y: 0.5, z: nearZ }, { x: 0, y: -0.05, z: nearZ }), "the point ends the front arm");
        assert.equal(hitsSegment({ x: wide, y: 0.5, z: nearZ }, { x: wide, y: -0.05, z: nearZ }), false, "narrower than the head");
        assert.ok(hitsSegment({ x: wide, y: 0.5, z: -nearZ }, { x: wide, y: -0.05, z: -nearZ }), "the chisel keeps the width");
        assert.equal(
          hitsSegment(
            { x: 0, y: 0.5 * headHeight, z: nearZ },
            { x: 0, y: 0.5 * headHeight, z: 2 * nearZ },
          ),
          false,
          "both arms have fallen below the middle of the eye",
        );
      });
    } finally {
      fixture.close();
    }
  });

  test("takes explicit tipWidth and tipHeight on a pickaxe", (): void => {
    const fixture = openPartFixture({
      narrow: AutoMovieArchetypeSledgehammer.part({
        kind: "pickaxe",
        length: 0.9,
        headMass: 3.2,
        kg: 4.2,
        tipWidth: 0.008,
        tipHeight: 0.01,
      }),
      wider: AutoMovieArchetypeSledgehammer.part({
        kind: "pickaxe",
        length: 0.9,
        headMass: 3.2,
        kg: 4.2,
        tipWidth: 0.016,
        tipHeight: 0.01,
      }),
    });
    try {
      const tipSpan = (id: string): number => {
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id },
            { type: "affordances" },
          ),
        );
        const face = affordances.find((a) => a.id === "face")!;
        assert.ok(face.surface?.type === "patch");
        const zs = face.surface.outline.map(({ z }) => z);
        return Math.max(...zs) - Math.min(...zs);
      };
      assert.ok(Math.abs(tipSpan("narrow") - 0.008) <= 1e-12);
      assert.ok(tipSpan("narrow") < tipSpan("wider"));
    } finally {
      fixture.close();
    }
  });
});
