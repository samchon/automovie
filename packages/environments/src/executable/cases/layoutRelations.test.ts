import { environmentCompiler } from "./environmentCompiler";
import { environmentAnchor } from "./environmentAnchor";
import { requireFixture } from "./requireFixture";
import { compileEnvironment } from "./compileEnvironment";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import {
  afterAll,
  describe,
  test,
} from "vitest";

afterAll(() => environmentCompiler.close());

import { requireDrawnFaults } from "./requireDrawnFaults";

describe("room relations", () => {
  test("a furnished room keeps its relations, clearances and faults", (): void => {
    const box = (
      id: string,
      width: number,
      depth: number,
      underside: number = 0,
    ): IAutoMovieModelDeclaration => ({
      type: "model",
      id,
      name: id,
      draw: { family: "box", units: {} },
      parts: [{ id: "body", shape: { type: "box", width, height: 1, depth } }],
      connections: [{
        parent: { part: null, offset: { y: underside } },
        child: { part: "body", align: { y: "min" } },
      }],
      physics: null,
    });
    const sofa = box("sofa", 2, 1);
    const table = box("table", 1, 0.6);
    // The left of who faces the sofa is its own right.
    const seat: IAutoMovieEnvironmentPiece = {
      id: "sofa",
      model: sofa,
      relation: { type: "wall", wall: "-z", along: { align: "start", offset: 1 } },
      clear: [{ name: "left", side: "right", depth: 0.5, width: 1 }],
    };
    const pieces: IAutoMovieEnvironmentPiece[] = [
      // A relation may name a piece that follows it.
      {
        id: "lamp",
        model: table,
        relation: { type: "next", piece: "sofa", gap: 0.1 },
      },
      seat,
      {
        id: "mirror",
        model: box("mirror", 0.5, 0.1, 1.2),
        relation: { type: "wall", wall: "+x", along: { align: "start", offset: 2 } },
      },
      {
        id: "coffee",
        model: table,
        relation: { type: "beside", piece: "sofa", side: "front", gap: 0.4, faces: "toward", along: { offset: 0.2 } },
        clear: [{ name: "front", side: "front", depth: 0.2 }],
      },
      { id: "stool", model: table, relation: { type: "at", at: { x: 2, z: 2 }, heading: 90 } },
    ];
    const compile = (
      params: Omit<IAutoMovieEnvironmentFurnishing, "type" | "room">,
    ) =>
      compileEnvironment({
        id: "house",
        entries: [
          {
            id: "room",
            type: "place", content: {
                type: "furnishing", room: { type: "size", width: 8, depth: 6 },
                ...params,
                pieces: params.pieces?.map((item) => ({
                  ...item, prop: item.prop ?? {},
                  model: "type" in item.model && item.model.type === "model"
                    ? { ...item.model, id: item.id } : item.model,
                })),
              },
          },
        ],
      });
    const placed = compile({ pieces });
    assert.ok(placed.success, JSON.stringify(placed));
    // The room reaches from -4 to 4 m along X and from -3 to 3 m along Z.
    for (const [role, x, y, z] of [
      ["sofa", -2, 0, -2.5],
      ["lamp", -0.4, 0, -2.7],
      ["mirror", 3.95, 0, -0.75],
      ["coffee", -1.8, 0, -1.3],
      ["stool", 2, 0, 2],
    ] as const) {
      const translation = environmentAnchor(placed.value, "room", role).position;
      assert.ok(
        nclose(translation.x, x, 1e-9) &&
          nclose(translation.y, y, 1e-9) &&
          nclose(translation.z, z, 1e-9),
        `${role} at ${JSON.stringify(translation)}`,
      );
    }
    assert.deepEqual(
      requireFixture(environmentCompiler.environment.supportReport(placed.value))
        .filter(({ status }) => status === "wall-borne")
        .map(({ node, support }) => [node, support]),
      [
        ["house/room/lamp", "house/room/walls/-z"],
        ["house/room/sofa", "house/room/walls/-z"],
        ["house/room/mirror", "house/room/walls/+x"],
      ],
    );

    // Its right is its local -X, so only there it is free.
    const near = (x: number) =>
      compile({
        pieces: [seat, { id: "plant", model: box("plant", 0.2, 0.2), relation: { type: "at", at: { x, z: -2.5 } } }],
      });
    assert.ok(near(-0.85).success);
    const entered = near(-3.2);
    const enteredFaults = requireDrawnFaults(entered);
    assert.match(enteredFaults[0]!.reason, /"plant" enters the free space "left" of "sofa"/);

    const early: IAutoMovieEnvironmentPiece = {
      id: "early",
      model: table,
      relation: { type: "beside", piece: "late", side: "front", gap: -1, minimumGap: 0, faces: "toward" },
    };
    const late = (offset: number): IAutoMovieEnvironmentPiece => ({
      id: "late",
      model: table,
      relation: { type: "wall", wall: "-z", along: { align: "start", offset } },
    });
    const faulty = compile({
      pieces: [
        early,
        late(0),
        { id: "other", model: table, relation: { type: "next", piece: "late", gap: -1, minimumGap: 0 } },
        { id: "none", model: table, relation: { type: "next", piece: "gone", elevation: -1 } },
      ],
    });
    const faults = requireDrawnFaults(faulty);
    assert.deepEqual(
      faults.map(({ path }) => path),
      ["early.relation.gap", "none.relation.elevation", "none.relation.piece", "other.relation.gap"].map(
        (path) => `$.entries.room.content.pieces.${path}`,
      ),
    );
    const beyond = compile({ pieces: [late(-1)] });
    assert.match(requireDrawnFaults(beyond)[0]!.reason, /"late" lies outside the room/);

    // An override stands in for the relation, whatever that says.
    const free = compile({
      pieces: [early],
      overrides: { early: { type: "at", at: { x: 1, z: 1 }, heading: 0 } },
    });
    assert.ok(free.success);
    assert.equal(environmentAnchor(free.value, "room", "early").position.x, 1);
  });
});
