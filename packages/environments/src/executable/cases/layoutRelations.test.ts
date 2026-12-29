import { AutoMovieEnvironmentRoom } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";
import { environmentCompiler } from "./environmentCompiler";
import { environmentAnchor } from "./environmentAnchor";
import { requireFixture } from "./requireFixture";
import { compileEnvironment } from "./compileEnvironment";
import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentArea,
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

  const attempt = (content: IAutoMovieEnvironmentFurnishing) => compileEnvironment({
    id: "flat", entries: [{ id: "room", type: "place", content }],
  });

  test("a furnished room hangs a wall piece at its stated elevation and reports repeated or empty clearances by name", (): void => {
    const panel = plainBox([1, 0.6, 0.05]);
    const hung = attempt(
      AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width: 4, depth: 4 },
        pieces: [
          { id: "board", model: panel, relation: { type: "wall", wall: "+x", along: { align: "start" }, elevation: 1.2 } },
        ],
      }),
    );
    const board = requireFixture(hung).placements.find(({ id }) => id === "flat/room/board")?.bounds;
    assert.ok(board);
    assert.ok(nclose(board.min.y, 1.2, 1e-9), `${board.min.y}`);
    assert.ok(nclose(board.max.x, 2, 1e-9), "its back meets the +x wall");
    const faulty = attempt(
      AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width: 4, depth: 4 },
        pieces: [
          {
            id: "board",
            model: panel,
            relation: { type: "wall", wall: "-z", along: { align: "start" } },
            clear: [
              { name: "reach", side: "front", depth: 0.5 },
              { name: "reach", side: "front", depth: 0.5 },
              { name: "none", side: "front", depth: 0 },
            ],
          },
        ],
      }),
    );
    const faults = requireDrawnFaults(faulty);
    assert.deepEqual(
      faults.map(({ path }) => path),
      [
        "$.entries.room.content.pieces.board.clear.none.depth",
        "$.entries.room.content.pieces.board.clear.reach",
      ],
    );
  });

  test("a crate stood in a kept-clear swing, beyond a wall or in a floor kept clear is drawn there and named", (): void => {
    const made = plainBox([0.6, 0.4, 0.5]);
    const crate = (layout: Partial<AutoMovieEnvironmentRoom.IProps>, at: { x: number; z: number }) => {
      const kit = AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width: 6, depth: 6 },
        ...layout,
        overrides: { crate: { type: "at", at, heading: 0 } },
        pieces: [{ id: "crate", model: made, relation: { type: "at", at: { x: 2, z: 2 } } }],
      });
      return compileEnvironment({
        id: "home",
        entries: [{ id: "room", type: "place", content: kit }],
      });
    };
    const swing: IAutoMovieEnvironmentArea[] = [{ id: "swing", outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 } }];
    // Clear of the swing, the crate stands.
    const clear = crate({ keepClear: swing }, { x: 2, z: 2 });
    assert.ok(clear.success, JSON.stringify(clear));
    const faulty = (
      result: ReturnType<typeof crate>,
      pattern: RegExp,
    ): void => {
      const faults = requireDrawnFaults(result);
      assert.equal(faults.length, 1);
      assert.match(faults[0]!.reason, pattern);
    };
    faulty(
      crate({ keepClear: swing }, { x: 0.1, z: 0.2 }),
      /"crate" enters the area "swing", which stays free, by [\d.]+ m/,
    );
    faulty(crate({}, { x: 5, z: 0 }), /"crate" lies outside the room/);
    faulty(
      crate(
        {
          room: { type: "size", width: 1.5, depth: 1.5 },
          keepClear: [{ id: "floor", outline: { type: "rectangle", x: -0.75, z: -0.75, width: 1.5, depth: 1.5 } }],
        },
        { x: 0, z: 0 },
      ),
      /"crate" enters the area "floor", which stays free, by [\d.]+ m/,
    );
    faulty(
      crate({ keepClear: [{ id: "bad", outline: { type: "rectangle", x: 2.5, z: 0, width: 1, depth: 1 } }] }, { x: 2, z: 2 }),
      /the area "bad" reaches out of the room/,
    );
  });

  test("a planned row takes either keys or a count and keeps independent pieces on a conflict", (): void => {
    type Row = NonNullable<AutoMovieEnvironmentRoom.IProps["rows"]>[number];
    const group = {
      id: "locker",
      wall: "-z",
      lead: "case",
      pieces: [
        { id: "case", model: plainBox([1, 1, 1]), relation: { type: "at", at: { x: 0, z: 0 } } },
      ],
    } as const;
    const furnish = (row: Row) =>
      attempt(AutoMovieEnvironmentRoom.furnishedRoom({
        room: { type: "size", width: 8, depth: 7 },
        pieces: [{ id: "spare", model: plainBox([1, 1, 1]), relation: { type: "wall", wall: "+z" } }],
        rows: [row],
      }));
    const roles = (result: ReturnType<typeof furnish>): string[] => {
      assert.ok(result.value);
      return result.value.placements.map(({ id }) => id).sort();
    };
    const keyed = furnish({ ...group, keys: ["a", "c"] });
    const counted = furnish({ ...group, count: 2 });
    assert.ok(keyed.success && counted.success);
    assert.deepEqual(roles(keyed), ["flat/room/locker-a", "flat/room/locker-c", "flat/room/spare"]);
    assert.deepEqual(roles(counted), ["flat/room/locker-1", "flat/room/locker-2", "flat/room/spare"]);
    for (const invalid of [
      // @ts-expect-error A row with explicit keys cannot also name a count.
      furnish({ ...group, keys: ["a"], count: 2 }),
      // @ts-expect-error A row must say how its groups are named.
      furnish(group),
    ]) {
      assert.deepEqual(requireDrawnFaults(invalid).map(({ path }) => path), [
        "$.entries.room.content.rows.locker.count",
      ]);
      assert.deepEqual(roles(invalid), ["flat/room/spare"]);
    }
  });

  test("a new kind of room is a list: its models, named measures, optional pieces and rows", () => {
    const room = { type: "size", width: 8, depth: 7 } as const;
    const plant = plainBox([0.4, 0.4, 0.4]);
    const waiting = (desk: ReturnType<typeof plainBox> | undefined, aisle: number, gap = aisle) => {
      const plan = AutoMovieEnvironmentRoom.plannedRoom({
        room, slots: {
          desk: { optional: true, model: desk, relation: { type: "wall", wall: "+z" } },
          "plant-1": { model: plant, relation: { type: "wall", wall: "-z", along: { align: "start" } } },
          "plant-2": { model: plant, relation: { type: "next", piece: "plant-1", gap } },
        },
      });
      const row = AutoMovieEnvironmentRoom.furnishedRoom({
        room, rows: [{
          id: "bench", count: 2, aisle, lead: "bench", pieces: [
            { id: "bench", model: plainBox([1.2, 0.45, 0.4]), relation: { type: "at", at: { x: 0, z: 0 } } },
            ...(desk ? [{ id: "bag", model: plant, relation: { type: "beside", piece: "bench", side: "left" } } as const] : []),
          ],
        }],
      });
      const value = requireFixture(attempt({ ...plan, rows: row.rows }));
      const bounds = (name: string) => {
        const box = value.placements.find(({ id }) => id === "flat/room/" + name)?.bounds;
        assert.ok(box);
        return box;
      };
      assert.ok(nclose(bounds("plant-2").min.x - bounds("plant-1").max.x, gap, 1e-9));
      if (desk) assert.ok(nclose(bounds("desk").max.x - bounds("desk").min.x, 1, 1e-9));
      return value.placements.map(({ id }) => id.replace("flat/room/", "")).sort();
    };
    assert.deepEqual(waiting(undefined, 1), ["bench-1", "bench-2", "plant-1", "plant-2"]);
    assert.deepEqual(waiting(plainBox([1, 1, 0.5]), 1, 0.3),
      ["bench-1", "bench-1/bag", "bench-2", "bench-2/bag", "desk", "plant-1", "plant-2"]);
  });
});
