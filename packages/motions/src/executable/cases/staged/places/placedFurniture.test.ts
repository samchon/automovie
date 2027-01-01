import { AutoMovieEnvironmentFeature } from "@automovie/environments";
import { environmentCompiler } from "./environmentCompiler";
import { environmentAnchor } from "./environmentAnchor";
import { requireFixture } from "./requireFixture";
import { compileEnvironment } from "./compileEnvironment";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRoomSpaceSize,
  IAutoMoviePartModel,
  IAutoMoviePropPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { AutoMovieArchetypePart, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { requireDrawnFaults } from "./requireDrawnFaults";

interface IBox {
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

/** Find a placed piece by its path in the room. */
function placement(
  environment: IAutoMovieCompiledEnvironment,
  role: string,
): IAutoMovieCompiledEnvironment["placements"][number] {
  const matches = environment.placements.filter(({ id }) => id === `flat/room/${role}`);
  assert.equal(matches.length, 1, role);
  const [piece] = matches;
  assert.ok(piece, role);
  return piece;
}
function box(environment: IAutoMovieCompiledEnvironment, role: string): IBox {
  const bounds = placement(environment, role).bounds;
  assert.ok(bounds, role);
  return bounds;
}
function cube(id: string, width = 0.2, height = 0.2, depth = 0.2): IAutoMoviePartModel {
  return AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "density", kgPerM3: 500 },
    },
    ports: {},
  })));
}

describe("placed furniture", () => {
  test("a prop publishes each model affordance as an anchor under its occurrence and leaves unstated articulation null", (): void => {
    const table = AutoMovieArchetypePart.use(AutoMovieArchetypeTable.part({ kind: "dining", mass: 34 }), { seed: 1 });
    requireFixture(environmentCompiler.parts.replace([AutoMovieArchetypePart.model("table", table)]));
    const sites = requireFixture(environmentCompiler.model.product({ type: "reference", target: "part-model", id: "table" }, { type: "affordances" }));
    const object = AutoMovieEnvironmentFeature.prop({
      model: table,
    });
    const placed = compileEnvironment({
      id: "dining",
      entries: [
        {
          id: "table",
          place: { offset: { x: 1, y: 0, z: 2 } },
          type: "place", content: object,
        },
      ],
    });
    assert.ok(placed.success, JSON.stringify(placed));
    for (const affordance of sites)
      assert.ok(
        environmentAnchor(placed.value, "table", affordance.id),
        `table/${affordance.id} is an anchor`,
      );
    assert.deepEqual(
      requireFixture(environmentCompiler.environment.props(placed.value)).map(({ node }) => node),
      ["dining/table"],
    );
    assert.ok(
      nclose(
        environmentAnchor(placed.value, "table", "stack").position.x,
        1 + sites.find(({ id }) => id === "stack")!.frame.translation.x,
        1e-9,
      ),
    );
    assert.ok(
      nclose(
        environmentAnchor(placed.value, "table", "stack").position.z,
        2 + sites.find(({ id }) => id === "stack")!.frame.translation.z,
        1e-9,
      ),
    );
    const bare = AutoMovieEnvironmentFeature.prop({
      model: cube("bare").root,
    });
    const alone = compileEnvironment({
      id: "bare",
      entries: [{ id: "bare", type: "place", content: bare }],
    });
    assert.ok(alone.success, JSON.stringify(alone));
    assert.deepEqual(
      requireFixture(environmentCompiler.environment.anchors(alone.value)).filter(({ path }) => path.length > 1),
      [],
    );
  });

  test("a prop's stated placement keeps its clearance free of another prop, and without it the same stand is admitted", (): void => {
    const chest = (placement?: IAutoMoviePropPlacement) =>
      AutoMovieEnvironmentFeature.prop({
        model: cube("chest").root,
        ...(placement === undefined ? {} : { placement }),
      });
    const swing: IAutoMoviePropPlacement = {
      relations: [],
      footprint: null,
      clearance: [
        {
          id: "swing",
          min: { x: -0.1, y: 0, z: 0.1 },
          max: { x: 0.1, y: 0.2, z: 0.6 },
        },
      ],
    };
    const stand = (placement: IAutoMoviePropPlacement | undefined, z: number) =>
      compileEnvironment({
        id: "hall",
        entries: [
          { id: "chest", type: "place", content: chest(placement) },
          {
            id: "crate",
            place: { offset: { x: 0, y: 0, z } },
            type: "place", content: AutoMovieEnvironmentFeature.prop({
              model: cube("crate").root,
            }),
          },
        ],
      });
    const blocked = stand(swing, 0.3);
    const faults = requireDrawnFaults(blocked);
    assert.ok(
      faults.some(({ reason }) =>
        reason.includes('clearance "swing" intersects staged prop "hall/crate"'),
      ),
      JSON.stringify(faults),
    );
    const clear = stand(swing, 0.8);
    assert.ok(clear.success, JSON.stringify(clear));
    const unstated = stand(undefined, 0.3);
    assert.ok(unstated.success, JSON.stringify(unstated));
  });

  test("a furnished room meets the four walls inward", (): void => {
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 8, depth: 6 };
    const table = cube("box", 1, 1, 0.6);
    const made = {
      type: "furnishing",
      room,
      pieces: ([["north", "+z"], ["east", "+x"], ["south", "-z"], ["west", "-x"]] as const).map(([id, wall]): IAutoMovieEnvironmentPiece => ({
        id, model: table.root, prop: {}, relation: { type: "wall", wall, along: { align: "start" } },
      })),
    } satisfies IAutoMovieEnvironmentFurnishing;
    const placed = compileEnvironment({
      id: "flat",
      entries: [{ id: "room", type: "place", content: made }],
    });
    assert.ok(placed.success, JSON.stringify(placed));
    const north = box(placed.value, "north");
    const east = box(placed.value, "east");
    const south = box(placed.value, "south");
    const west = box(placed.value, "west");
    assert.ok(nclose(north.max.z, 3, 1e-9), "the +z wall piece's back meets the wall");
    assert.ok(nclose(east.max.x, 4, 1e-9), "the +x wall piece's back meets the wall");
    assert.ok(nclose(south.min.z, -3, 1e-9), "the -z wall piece's back meets the wall");
    assert.ok(nclose(west.min.x, -4, 1e-9), "the -x wall piece's back meets the wall");
    assert.ok(
      north.min.z < 3 &&
        east.min.x < 4 &&
        south.max.z > -3 &&
        west.max.x > -4,
      "every piece extends into the room",
    );
    const rebuild = (pieces: typeof made.pieces) => requireFixture(compileEnvironment({
      id: "flat", entries: [{ id: "room", type: "place", content: { ...made, pieces } }],
    }));
    const reverse = rebuild([...made.pieces].reverse());
    const changed = rebuild(made.pieces.map((piece) => piece.id === "north"
      ? { ...piece, model: cube("narrow", 0.5, 1, 0.6).root } : piece));
    const removed = rebuild(made.pieces.filter(({ id }) => id !== "north"));
    assert.ok(!removed.placements.some(({ id }) => id === "flat/room/north"));
    const undo = rebuild(made.pieces);
    const narrow = box(changed, "north");
    assert.ok(nclose(narrow.max.x - narrow.min.x, 0.5, 1e-9));
    for (const { id } of made.pieces) {
      const expected = box(placed.value, id);
      assert.deepEqual(box(reverse, id), expected);
      assert.deepEqual(box(undo, id), expected);
      if (id !== "north") {
        assert.deepEqual(box(changed, id), expected);
        assert.deepEqual(box(removed, id), expected);
      }
    }
    // Each piece's front, its local +Z, faces into the room.
    for (const [role, inward] of [
      ["north", { x: 0, y: 0, z: -1 }],
      ["east", { x: -1, y: 0, z: 0 }],
      ["south", { x: 0, y: 0, z: 1 }],
      ["west", { x: 1, y: 0, z: 0 }],
    ] as const) {
      const front: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        environmentAnchor(placed.value, "room", role).rotation,
        { x: 0, y: 0, z: 1 },
      );
      assert.ok(
        nclose(front.x, inward.x, 1e-9) && nclose(front.z, inward.z, 1e-9),
        `${role} faces ${JSON.stringify(front)}`,
      );
    }
  });
});
