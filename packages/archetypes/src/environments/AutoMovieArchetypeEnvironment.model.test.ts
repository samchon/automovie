import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { walkablePatches } from "../internal/test/archetypes/walkablePatches";
import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";

import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "./AutoMovieArchetypeEnvironment";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { requireDrawnFaults } from "../executable/cases/internal/requireDrawnFaults";

const DECLARATION: IAutoMovieModelDeclaration = {
  id: "box",
  name: "box",
  type: "model", location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 21, column: 3 },
  draw: { family: "box", units: {} },
  parts: [
    {
      id: "body",
      shape: { type: "box", width: 1, height: 1, depth: 1 },
    },
  ],
  physics: null,
};

function declared(id: string): IAutoMovieModelDeclaration {
  return { ...DECLARATION, id };
}

describe("AutoMovieArchetypeEnvironment.model", (): void => {
  test("shares one compiled model across entries of equal declared sources", (): void => {
    const first = AutoMovieArchetypeEnvironment.model({ model: declared("first") });
    const second = AutoMovieArchetypeEnvironment.model({ model: declared("second") });
    const place = requireArchetypeFixture(
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 41, column: 7 },
        id: "site",
        entries: [
          { id: "one", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 44, column: 24 }, content: first },
          { id: "two", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 45, column: 24 }, content: second, place: { offset: { x: 3, y: 0, z: 0 } } },
        ],
      }),
    );
    assert.deepEqual(place.placements.map(({ id }) => id), ["site/one", "site/two"]);
    assert.ok(place.placements[0]!.model);
    assert.equal(place.placements[0]!.model.key, place.placements[1]!.model?.key);
  });

  test("publishes an authored anchor under its entry, carried by the placement, and a stated prop as a runtime prop", (): void => {
    const content = AutoMovieArchetypeEnvironment.model({
        model: declared("anchored"),
        anchors: {
          top: {
            position: { x: 0.1, y: 1, z: -0.2 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        prop: { articulation: null },
      });
    const place = requireArchetypeFixture(
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 66, column: 7 },
        id: "site",
        entries: [
          {
            id: "block",
            place: { offset: { x: 3, y: 0, z: 4 } },
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 72, column: 13 }, content,
          },
        ],
      }),
    );
    const top = environmentAnchor(place, "block", "top").position;
    assert.ok(
      nclose(top.x, 3.1, 1e-9) && nclose(top.y, 1, 1e-9) && nclose(top.z, 3.8, 1e-9),
      JSON.stringify(top),
    );
    assert.deepEqual(
      requireArchetypeFixture(environmentCompiler.environment.props(place)).map(({ node }) => node),
      ["site/block"],
    );
  });

  test("stands a stated space with its entry, shifted and turned, and reports one on a leaning frame", (): void => {
    const content = AutoMovieArchetypeEnvironment.model({
        model: declared("deck"),
        space: {
          id: "deck",
          surfaces: [
            {
              id: "top",
              kind: "platform",
              polygon: [
                { x: 0, y: 0, z: 0 },
                { x: 2, y: 0, z: 0 },
                { x: 2, y: 0, z: 1 },
                { x: 0, y: 0, z: 1 },
              ],
              height: { kind: "constant", value: 1 },
            },
          ],
          walkable: ["top"],
        },
      });
    const about = (axis: IAutoMovieVector3, degrees: number) =>
      AutoMovieGeometryQuaternion.prepareAxisAngle(axis)(degrees);
    const place = requireArchetypeFixture(
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 112, column: 7 },
        id: "site",
        entries: [
          {
            id: "deck",
            place: {
              offset: { x: 3, y: 0, z: 4 },
              turn: about({ x: 0, y: 1, z: 0 }, 90),
            },
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 121, column: 13 }, content,
          },
        ],
      }),
    );
    const piece = place.placements[0]!.frame;
    const world = (local: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.add(
        piece.position,
        AutoMovieGeometryQuaternion.rotateVector(piece.rotation!, local),
      );
    const surfaces = place.spaces.flatMap(({ id }) =>
      requireArchetypeFixture(environmentCompiler.environment.supports({
        environment: place,
        spaceId: id,
      })),
    );
    assert.equal(surfaces.length, 1);
    const top = surfaces[0]!;
    assert.deepEqual(walkablePatches(place).map((patch) => patch.surfaceId), [top.surfaceId]);
    const corners = content.space!.surfaces[0]!.polygon;
    assert.equal(top.boundary.length, corners.length);
    top.boundary.forEach((vertex, i): void => {
      const expected = world(corners[i]!);
      assert.ok(
        nclose(vertex.x, expected.x, 1e-9) && nclose(vertex.z, expected.z, 1e-9),
        JSON.stringify([vertex, expected]),
      );
    });
    // The quarter turn carries the deck's +X edge onto world -Z.
    assert.ok(nclose(top.boundary[1]!.z, 2, 1e-9), JSON.stringify(top.boundary));
    const ground = requireArchetypeFixture(environmentCompiler.environment.ground({
      environment: place,
      spaceId: top.spaceId,
      surfaceId: top.surfaceId,
      x: 3,
      z: 4,
    }));
    assert.ok(ground);
    assert.ok(vclose({ x: 3, y: ground.height, z: 4 }, world({ x: 0, y: 1, z: 0 }), 1e-9));

    const leaning = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 162, column: 21 },
      id: "site",
      entries: [
        { id: "deck", place: { turn: about({ x: 1, y: 0, z: 0 }, 10) }, type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 165, column: 73 }, content },
      ],
    });
    const faults = requireDrawnFaults(leaning);
    assert.ok(
      faults.some(
        ({ path, reason }) => path.startsWith("$.entries.deck") && /leans/.test(reason),
      ),
      JSON.stringify(faults),
    );
  });

  test("reports a non-unit anchor rotation by its path", (): void => {
    const content = AutoMovieArchetypeEnvironment.model({
      model: declared("scaled"),
      anchors: {
        top: {
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 2 },
        },
      },
    });
    const result = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 187, column: 20 },
      id: "site",
      entries: [{ type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironment.model.test.ts", line: 189, column: 19 }, id: "block", content }],
    });
    const faults = requireDrawnFaults(result);
    assert.ok(
      faults.some(({ path }) => path.includes("anchors.top")),
      JSON.stringify(faults),
    );
  });
});
