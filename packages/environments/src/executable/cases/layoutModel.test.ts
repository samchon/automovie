import { AutoMovieEnvironmentFeature } from "../../index";
import { environmentCompiler } from "./environmentCompiler";
import { walkablePatches } from "./walkablePatches";
import { environmentAnchor } from "./environmentAnchor";
import { compileEnvironment } from "./compileEnvironment";
import { AutoMovieGeometryQuaternion,AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose,vclose } from "@automovie/config";

import type { IAutoMovieModelDeclaration,IAutoMovieVector3 } from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { requireFixture } from "./requireFixture";
import { requireDrawnFaults } from "./requireDrawnFaults";

const DECLARATION: IAutoMovieModelDeclaration = {
  id: "box",
  name: "box",
  type: "model",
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

describe("AutoMovieEnvironmentFeature.model", (): void => {
  test("shares one compiled model across entries of equal declared sources", (): void => {
    const first = AutoMovieEnvironmentFeature.model({ model: declared("first") });
    const second = AutoMovieEnvironmentFeature.model({ model: declared("second") });
    const place = requireFixture(
      compileEnvironment({
        id: "site",
        entries: [
          { id: "one", type: "place", content: first },
          { id: "two", type: "place", content: second, place: { offset: { x: 3, y: 0, z: 0 } } },
        ],
      }),
    );
    assert.deepEqual(place.placements.map(({ id }) => id), ["site/one", "site/two"]);
    assert.ok(place.placements[0]!.model);
    assert.equal(place.placements[0]!.model.key, place.placements[1]!.model?.key);
  });

  test("publishes an authored anchor under its entry, carried by the placement, and a stated prop as a runtime prop", (): void => {
    const content = AutoMovieEnvironmentFeature.model({
        model: declared("anchored"),
        anchors: {
          top: {
            position: { x: 0.1, y: 1, z: -0.2 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
        prop: {},
      });
    const place = requireFixture(
      compileEnvironment({
        id: "site",
        entries: [
          {
            id: "block",
            place: { offset: { x: 3, y: 0, z: 4 } },
            type: "place", content,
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
      requireFixture(environmentCompiler.environment.props(place)).map(({ node }) => node),
      ["site/block"],
    );
  });

  test("stands a stated space with its entry, shifted and turned, and reports one on a leaning frame", (): void => {
    const content = AutoMovieEnvironmentFeature.model({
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
    const place = requireFixture(
      compileEnvironment({
        id: "site",
        entries: [
          {
            id: "deck",
            place: {
              offset: { x: 3, y: 0, z: 4 },
              turn: about({ x: 0, y: 1, z: 0 }, 90),
            },
            type: "place", content,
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
      requireFixture(environmentCompiler.environment.supports({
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
    const ground = requireFixture(environmentCompiler.environment.ground({
      environment: place,
      spaceId: top.spaceId,
      surfaceId: top.surfaceId,
      x: 3,
      z: 4,
    }));
    assert.ok(ground);
    assert.ok(vclose({ x: 3, y: ground.height, z: 4 }, world({ x: 0, y: 1, z: 0 }), 1e-9));

    const tilted = compileEnvironment({
      id: "site",
      entries: [
        { id: "deck", place: { turn: about({ x: 1, y: 0, z: 0 }, 10) }, type: "place", content },
      ],
    });
    assert.ok(tilted.success, tilted.success ? "" : JSON.stringify(tilted.errors));

    const leaning = compileEnvironment({
      id: "site",
      entries: [
        { id: "deck", place: { turn: about({ x: 1, y: 0, z: 0 }, 100) }, type: "place", content },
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

  test("keeps tilted deck support and collision together through a vertical turn and undo", () => {
    const api = environmentCompiler.environment;
    const roll = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
    const content = AutoMovieEnvironmentFeature.model({
      model: declared("deck"),
      space: {
        id: "deck", walkable: ["top"], surfaces: [{
          id: "top", kind: "platform", height: { kind: "constant", value: 0 },
          polygon: [
            { x: 1, y: 0, z: -1 }, { x: 3, y: 0, z: -1 },
            { x: 3, y: 0, z: 1 }, { x: 1, y: 0, z: 1 },
          ],
        }],
      },
    });
    const read = (angle: number) => {
      const environment = requireFixture(compileEnvironment({
        id: "ship", frame: { position: { x: 0, y: 0, z: 0 }, rotation: roll(angle) },
        entries: [{ id: "floor", type: "place", content }],
      }));
      const spaceId = environment.spaces[0]!.id;
      const point = { spaceId, x: angle === 30 ? Math.sqrt(3) : angle === 90 ? 0 : 2, z: 0 };
      const direct = requireFixture(api.ground({ environment, ...point }));
      const prepared = requireFixture(api.prepare({ environment, spaces: [spaceId], anchors: [] }));
      assert.deepEqual(requireFixture(prepared.read(point)), direct);
      const batch = prepared.batch([{ ...point, z: 8 }, point]);
      assert.equal(requireFixture(batch[0]!), null);
      assert.deepEqual(requireFixture(batch[1]!), direct);
      const supports = requireFixture(api.supports({ environment, spaceId }));
      assert.equal(supports.length, 1);
      const world = requireFixture(api.collisionWorld(environment));
      const patches = world.anchored.filter(({ geometry }) => geometry.kind === "ground" && geometry.spaceId === spaceId);
      if (angle === 90) {
        assert.equal(direct, null);
        assert.deepEqual(patches, []);
        assert.ok(supports[0]!.boundary.every(({ x }) => nclose(x, 0, 1e-9)));
      } else {
        const expected = angle === 30 ? 1 : 0;
        assert.ok(direct && nclose(direct.height, expected, 1e-9), JSON.stringify(direct));
        assert.equal(patches.length, 1);
        const { geometry, frame } = patches[0]!;
        assert.deepEqual(frame, { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
        assert.ok(geometry.kind === "ground" && geometry.rule.kind === "plane");
        const { originHeight, slopeX } = geometry.rule;
        assert.ok(nclose(originHeight + slopeX * point.x, expected, 1e-9));
      }
      return { direct, supports, patches };
    };
    const original = read(0);
    read(30);
    read(90);
    assert.deepEqual(read(0), original);
  });

  test("reports a non-unit anchor rotation by its path", (): void => {
    const content = AutoMovieEnvironmentFeature.model({
      model: declared("scaled"),
      anchors: {
        top: {
          position: { x: 0, y: 1, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 2 },
        },
      },
    });
    const result = compileEnvironment({
      id: "site",
      entries: [{ type: "place", id: "block", content }],
    });
    const faults = requireDrawnFaults(result);
    assert.ok(
      faults.some(({ path }) => path.includes("anchors.top")),
      JSON.stringify(faults),
    );
  });
});
