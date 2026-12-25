import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const REFERENCE = AutoMovieArchetypeWindowCovering.REFERENCE;

describe("AutoMovieArchetypeWindowCovering", (): void => {
  test("lays each cloth's heading on the hooks of the closed rod", (): void => {
    const rod = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeWindowCovering.create({
          kind: "curtain",
          ...REFERENCE.curtain,
        }),
      ),
    ).model;
    const cloth = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeWindowCovering.create({
          kind: "curtainPanel",
          ...REFERENCE.curtainPanel,
        }),
      ),
    ).model;
    const place = (model: typeof rod, id: string): IAutoMovieVector3 => {
      const found = model.affordances.find((candidate) => candidate.id === id);
      assert.ok(found !== undefined, id);
      return found.frame.translation;
    };
    for (const side of ["left", "right"] as const) {
      const root = AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.add(
          place(rod, `${side}Hook0`),
          place(rod, `${side}Hook10`),
        ),
        0.5,
      );
      const near = (held: string, hook: string): void => {
        const apart = AutoMovieGeometryVector3.distance(
          AutoMovieGeometryVector3.add(root, place(cloth, held)),
          place(rod, hook),
        );
        assert.ok(apart < 1e-9, `${hook} is ${apart} m from ${held}`);
      };
      // The eyelets count from the heading's +X end.
      for (let index = 0; index <= 10; ++index)
        near(
          `eyelet${index}`,
          `${side}Hook${side === "left" ? 10 - index : index}`,
        );
      near(side === "left" ? "rightCorner" : "leftCorner", `${side}HemFoot`);
    }
  });

  test("builds venetian blinds from their own layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        kind: "blinds",
        ...REFERENCE.blinds,
      }),
    );
    assert.ok(built.success, JSON.stringify(built));
  });

  test("honours custom blinds build geometry and reports fittings too small for the tassel", (): void => {
    const custom = AutoMovieArchetypeWindowCovering.create({
      kind: "blinds",
      ...REFERENCE.blinds,
      build: {
        ladder: 0.3,
        ladderCord: 0.6,
        fitting: 0.7,
        inset: 1.5,
        tassel: [
          { at: 0, width: 0.7 },
          { at: 0.5, width: 1 },
          { at: 1, width: 0.5 },
        ],
      },
    });
    const built = requireArchetypeFixture(compiler.model.compile(custom));
    const reader = requireArchetypeFixture(
      compiler.model.prepare(built, { tables: ["extent"], sites: [] }),
    );
    const extent = (part: string, along: IAutoMovieVector3) =>
      requireArchetypeFixture(reader.read({ type: "extent", parts: [part], state: {}, along }));
    const tilterX = extent("tilter", { x: 1, y: 0, z: 0 });
    const expectedFitting: number = 0.7 * REFERENCE.blinds.headHeight;
    assert.ok(
      Math.abs((tilterX.max - tilterX.min) - expectedFitting) <= 1e-9,
      `tilter width ${tilterX.max - tilterX.min}`,
    );
    const expectedCenter: number = REFERENCE.blinds.width / 2 - 1.5 * REFERENCE.blinds.headHeight;
    assert.ok(
      Math.abs((tilterX.min + tilterX.max) / 2 - expectedCenter) <= 1e-9,
      `tilter inset ${(tilterX.min + tilterX.max) / 2}`,
    );
    const tasselPart = custom.parts.find(({ id }) => id === "tassel");
    assert.ok(tasselPart?.shape.type === "tube" && tasselPart.shape.stations.length === 3);

    const tight = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        kind: "blinds",
        ...REFERENCE.blinds,
        build: { fitting: 0.05 },
      }),
    );
    const faults = requireDrawnFaults(tight);
    assert.ok(faults.some(({ reason }) => reason.includes("hangs in front of the slats")));
  });

  test("reports a blind without slats, naming their count", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        kind: "blinds",
        ...REFERENCE.blinds,
        slatCount: 0,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(({ segments }) => segments.includes("slatCount")),
    );
  });
});
