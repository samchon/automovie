import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMoviePhysicsSoftBody } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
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
    );
    const site = (id: string): IAutoMovieVector3 =>
      rod.affordances.find((candidate) => candidate.id === id)!.frame
        .translation;
    const panel = requireArchetypeFixture(
      compiler.model.product(cloth, { type: "features" }),
    ).find(({ partId }) => partId === "panel")!.frame;
    const columns = 11;
    const rows = 9;
    for (const side of ["left", "right"] as const) {
      const lattice = AutoMoviePhysicsSoftBody.textile({
        id: side,
        textile: {
          type: "textile",
          columns,
          rows,
          friction: 0.3,
          solver: {
            fixedStepDuration: 1 / 240,
            gravity: { x: 0, y: -9.80665, z: 0 },
            drag: 1,
            iterations: 8,
            stiffness: { structural: 1, shear: 0.5, bend: 0.1 },
            referenceSpeed: 2,
            maxSteps: 240,
          },
        },
        root: {
          position: AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.add(
              site(`${side}Hook0`),
              site(`${side}Hook10`),
            ),
            0.5,
          ),
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        dimensions: cloth.model.dimensions,
        panel: { position: panel.translation, rotation: panel.rotation },
      });
      assert.ok(lattice.success, JSON.stringify(lattice));
      const particle = (row: number, column: number): IAutoMovieVector3 => {
        const at = 3 * (row * columns + column);
        const [x, y, z] = lattice.value.rest.slice(at, at + 3);
        return { x: x!, y: y!, z: z! };
      };
      const near = (actual: IAutoMovieVector3, hook: string): void => {
        const apart = AutoMovieGeometryVector3.distance(actual, site(hook));
        assert.ok(apart < 1e-9, `${hook} is ${apart} m from its particle`);
      };
      // The law counts its columns from the heading's +X end.
      for (let column = 0; column < columns; ++column)
        near(
          particle(0, column),
          `${side}Hook${side === "left" ? 10 - column : column}`,
        );
      near(
        particle(rows - 1, side === "left" ? columns - 1 : 0),
        `${side}HemFoot`,
      );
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
