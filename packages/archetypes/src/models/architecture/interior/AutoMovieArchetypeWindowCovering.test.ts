import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeWindowCovering } from "./AutoMovieArchetypeWindowCovering";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const FILE =
  "src/models/architecture/interior/AutoMovieArchetypeWindowCovering.test.ts";
const REFERENCE = AutoMovieArchetypeWindowCovering.REFERENCE;

describe("AutoMovieArchetypeWindowCovering", (): void => {
  test("lays each cloth's heading on the hooks of the closed rod", (): void => {
    const rod = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeWindowCovering.create({
          location: { file: FILE, line: 18, column: 9 },
          kind: "curtain",
          ...REFERENCE.curtain,
        }),
      ),
    ).model;
    const cloth = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeWindowCovering.create({
          location: { file: FILE, line: 27, column: 9 },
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

  test("builds venetian blinds from their authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 25, column: 7 },
        kind: "blinds",
        ...REFERENCE.blinds,
      }),
    );
    assert.ok(built.success, JSON.stringify(built));
  });

  test("reports a blind without slats, naming their count", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeWindowCovering.create({
        location: { file: FILE, line: 36, column: 7 },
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
