import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRelation,
  IAutoMovieEnvironmentRelationAt,
  IAutoMovieEnvironmentSpan,
  IAutoMovieError,
  IAutoMovieModel,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { triangulateRegion } from "../../planar-region/triangulateRegion";
import { buildEnvironmentSolid } from "../buildEnvironmentSolid";
import { compileEnvironment } from "../compileEnvironment";
import { createEnvironmentMemory } from "../createEnvironmentMemory";
import { layEnvironmentPlate } from "../layEnvironmentPlate";

describe("draftEnvironmentFurnishing", (): void => {
  it("places by every relation where a hand computes it", (): void => {
    const place = compile({
      type: "furnishing",
      room: { type: "size", width: 4, depth: 3 },
      pieces: [
        // Declared before the pieces they stand by.
        piece("cup", CUP, {
          type: "on",
          piece: "table",
          site: "top",
          at: { x: 0.2, z: 0.1 },
        }),
        piece("chair", CHAIR, {
          type: "beside",
          piece: "table",
          side: "left",
          gap: -0.1,
          faces: "toward",
        }),
        piece("table", TABLE, {
          type: "beside",
          piece: "sofa",
          side: "front",
          gap: 0.4,
        }),
        piece("shelf", SHELF, { type: "next", piece: "sofa", gap: 0.1 }),
        piece("sofa", SOFA, {
          type: "wall",
          wall: "-x",
          along: { align: "start", offset: 0.2 },
        }),
        piece("lamp", CUP, { type: "at", at: { x: 1.5, z: -1 }, elevation: 2 }),
      ],
    });
    // Who faces -x has +Z on the left, so the wall starts at z = 1.5.
    stands(place, "room/sofa", { x: -1.5, y: 0, z: 0.3 }, { x: 1, y: 0, z: 0 });
    stands(place, "room/shelf", { x: -1.85, y: 0, z: -1.05 }, { x: 1, y: 0, z: 0 });
    stands(place, "room/table", { x: -0.3, y: 0, z: 0.3 }, { x: 1, y: 0, z: 0 });
    // The table faces +X, so its left is -Z.
    stands(place, "room/chair", { x: -0.3, y: 0, z: -0.35 }, { x: 0, y: 0, z: 1 });
    stands(place, "room/cup", { x: -0.2, y: 0.5, z: 0.1 }, { x: 1, y: 0, z: 0 });
    stands(place, "room/lamp", { x: 1.5, y: 2, z: -1 }, { x: 0, y: 0, z: 1 });
    stands(place, "room/table/top", { x: -0.3, y: 0.5, z: 0.3 }, { x: 1, y: 0, z: 0 });
    assert.deepEqual(
      place.stage.set.map(({ node }) => node),
      ["cup", "chair", "table", "shelf", "sofa", "lamp"].map(
        (id) => `yard/room/${id}`,
      ),
    );
  });

  it("stands two chairs a gap apart about the middle of a table", (): void => {
    const chair = (id: string, own: "start" | "end", offset: number) =>
      piece(id, CHAIR, {
        type: "beside",
        piece: "table",
        side: "back",
        gap: 0.2,
        along: { align: "center", own, offset },
      });
    const place = compile(
      room([
        piece("table", TABLE, { type: "at", at: { x: 0, z: 0 }, heading: 180 }),
        chair("left", "end", -0.1),
        chair("right", "start", 0.1),
      ]),
    );
    // Behind the table, who faces it has -X on the left.
    const out = { x: 0, y: 0, z: -1 };
    stands(place, "room/left", { x: -0.35, y: 0, z: 0.75 }, out);
    stands(place, "room/right", { x: 0.35, y: 0, z: 0.75 }, out);
  });

  it("stands two chairs the stated length apart about the middle of a table", (): void => {
    const chair = (id: string, along: IAutoMovieEnvironmentSpan) =>
      piece(id, CHAIR, {
        type: "beside",
        piece: "table",
        side: "back",
        gap: 0.2,
        along,
      });
    const table = piece("table", TABLE, {
      type: "at",
      at: { x: 0, z: 0 },
      heading: 180,
    });
    const place = compile(
      room([
        table,
        chair("left", { align: "center", own: "end", apart: 0.3 }),
        chair("right", { align: "center", own: "start", apart: 0.3 }),
      ]),
    );
    // Behind the table, who faces it has -X on the left: 0.3 m between the chairs.
    const out = { x: 0, y: 0, z: -1 };
    stands(place, "room/left", { x: -0.4, y: 0, z: 0.75 }, out);
    stands(place, "room/right", { x: 0.4, y: 0, z: 0.75 }, out);
    const errors = refuse(
      room([
        table,
        chair("left", { align: "center", apart: 0.3 }),
        chair("right", { align: "center", own: "start", apart: -0.1 }),
      ]),
    );
    assert.deepEqual(
      errors.map(({ path, value }) => [
        path.slice("entries.room.content.pieces.".length),
        value,
      ]),
      [
        ["left.relation.along.own", "center"],
        ["right.relation.along.apart", -0.1],
      ],
    );
  });

  it("stands a piece past the depth of one across, wherever that one stands", (): void => {
    const sofa = piece("sofa", SOFA, { type: "at", at: { x: 0, z: -1 } });
    const chair = (across: string): IAutoMovieEnvironmentPiece =>
      piece("chair", CHAIR, {
        type: "beside",
        piece: "sofa",
        side: "front",
        gap: 0.4,
        across,
        faces: "toward",
      });
    // The sofa's front at -0.5, the gap, the table's 0.6, the gap, half a chair.
    const at = { x: 0, y: 0, z: 1.15 };
    const toward = { x: 0, y: 0, z: -1 };
    for (const table of [
      piece("table", TABLE, {
        type: "beside",
        piece: "sofa",
        side: "front",
        gap: 0.4,
      }),
      piece("table", TABLE, { type: "at", at: { x: 1.2, z: 0.2 } }),
    ])
      stands(
        compile(room([sofa, table, chair("table")])),
        "room/chair",
        at,
        toward,
      );
    const [error] = refuse(room([sofa, chair("desk")]));
    assert.equal(error!.path, "entries.room.content.pieces.chair.relation.across");
    assert.equal(error!.value, "desk");
    assert.deepEqual("feasible" in error! && error.feasible, {
      kind: "alternatives",
      values: ["sofa"],
    });
  });

  it("publishes the wall behind a piece and the props it is told to", (): void => {
    const place = compile(
      room([
        {
          ...piece("sofa", SOFA, { type: "wall", wall: "+z", gap: 0.1 }),
          prop: { articulation: null },
        },
      ]),
    );
    stands(place, "room/sofa", { x: 0, y: 0, z: 1.4 - 0.5 }, { x: 0, y: 0, z: -1 });
    assert.deepEqual(
      place.runtime.props.map(({ node }) => node),
      ["yard/room/sofa"],
    );
    const [support] = place.support;
    assert.equal(support!.node, "yard/room/sofa");
  });

  it("refuses a piece that meets a wall, a piece or a free floor", (): void => {
    const sofa = piece("sofa", SOFA, { type: "at", at: { x: 0, z: 0 } });
    const shelf = (x: number, z: number, elevation?: number) =>
      piece("shelf", SHELF, {
        type: "at",
        at: { x, z },
        ...(elevation === undefined ? {} : { elevation }),
      });
    const clear = [{ name: "legs", side: "front", depth: 0.6 }] as const;
    for (const [pieces, path, value, names] of [
      // The room ends at x = 1.9, and the shelf at 2.05.
      [[sofa, shelf(1.8, 0)], "pieces.shelf.relation.at.x", 1.8, ["shelf"]],
      [[sofa, shelf(1.1, 0)], "pieces.shelf.relation", 0.15, ["shelf", "sofa"]],
      [
        [{ ...sofa, clear }, shelf(0, 1)],
        "pieces.shelf.relation",
        0.25,
        ["shelf", "legs", "sofa"],
      ],
      [
        [shelf(0, 1), { ...sofa, clear }],
        "pieces.sofa.clear.legs",
        0.25,
        ["shelf", "legs", "sofa"],
      ],
    ] as const) {
      const errors = refuse(room(pieces));
      assert.equal(errors.length, 1, JSON.stringify(errors, null, 2));
      assert.equal(errors[0]!.path, `entries.room.content.${path}`);
      assert.ok(
        nclose(errors[0]!.value as number, value, 1e-9),
        `${errors[0]!.value} is not ${value}`,
      );
      for (const name of names) assert.ok(errors[0]!.reason.includes(`"${name}"`));
    }
    // It touches, and it hangs clear above.
    compile(room([sofa, shelf(1.25, 0)]));
    compile(room([sofa, shelf(0, 0, 0.8)]));
  });

  it("tells a stated origin where it fits", (): void => {
    const sofa = piece("sofa", SOFA, { type: "at", at: { x: 0, z: 0 } });
    const shelf = (x: number, z: number, heading: number = 0) =>
      piece("shelf", SHELF, { type: "at", at: { x, z }, heading });
    // The shelf of 0.5 by 0.3 m stays in a room of 3.8 by 3 m.
    const left = refuse(room([shelf(2, -2)]));
    assert.deepEqual(
      left.map(({ path }) => path.slice("entries.room.content.pieces.".length)),
      ["shelf.relation.at.x", "shelf.relation.at.z"],
    );
    for (const [at, limit] of [1.65, 1.35].entries()) {
      const error = left[at]!;
      assert.ok("feasible" in error && error.feasible?.kind === "range");
      assert.ok(nclose(error.feasible.minimum!, -limit, 1e-9));
      assert.ok(nclose(error.feasible.maximum!, limit, 1e-9));
    }

    /** The origin that the only finding advises. */
    const advised = (
      pieces: readonly IAutoMovieEnvironmentPiece[],
      words: string,
    ): { x: number; z: number } => {
      const [error, ...rest] = refuse(room(pieces));
      assert.equal(rest.length, 0);
      const found = /^move its origin to x (\S+), z (\S+), (.*)$/.exec(
        (error as { fix: string }).fix,
      );
      assert.ok(found !== null, JSON.stringify(error));
      assert.equal(found[3], words);
      return { x: Number(found[1]), z: Number(found[2]) };
    };
    // The sofa reaches 1 m along X and 0.5 m along Z, so past its front is nearer.
    const beside = advised(
      [sofa, shelf(0.8, 0.5)],
      "the nearest clear origin at this heading",
    );
    assert.ok(nclose(beside.x, 0.8, 1e-9) && nclose(beside.z, 0.65, 1e-9));
    compile(room([sofa, shelf(beside.x, beside.z)]));
    // Past the floor that the sofa keeps free.
    const past = advised(
      [
        { ...sofa, clear: [{ name: "legs", side: "front", depth: 0.4 }] },
        shelf(0.9, 0.7),
      ],
      "the nearest clear origin at this heading",
    );
    assert.ok(nclose(past.x, 1.25, 1e-9) && nclose(past.z, 0.7, 1e-9));
    // A turned box has no exact rectangle, and its answer still stands.
    const turned = advised(
      [sofa, shelf(1.1, 0, 30)],
      "a clear origin at this heading",
    );
    compile(room([sofa, shelf(turned.x, turned.z, 30)]));
    // A piece whose author wrote its origin elsewhere is named by that field.
    const [overlap] = refuse(
      room([
        sofa,
        piece("shelf", SHELF, {
          type: "at",
          at: { x: 0.8, z: 0.5 },
          axis: "overrides.shelf",
        }),
      ]),
    );
    assert.equal("axis" in overlap! && overlap.axis, "overrides.shelf");
    assert.equal(overlap!.path, "entries.room.content.pieces.shelf.relation");

    const [none] = refuse({
      type: "furnishing",
      room: { type: "size", width: 2, depth: 1.2 },
      pieces: [sofa, shelf(0, 0)],
    });
    assert.match((none as { fix: string }).fix, /no clear origin exists/);
    const [wide] = refuse({
      type: "furnishing",
      room: { type: "size", width: 1, depth: 1 },
      pieces: [sofa],
    });
    assert.match((wide as { fix: string }).fix, /wider than the room/);
  });

  it("places a box with the free floor that is wider than it", (): void => {
    const shelf = (depth: number, side: "front" | "left") =>
      compile(
        room([
          {
            ...piece("shelf", SHELF, {
              type: "wall",
              wall: "-z",
              along: { align: "start" },
              withClear: true,
            }),
            clear: [{ name: "reach", side, depth, width: 0.9 }],
          },
        ]),
      );
    // A width of 0.9 m overhangs the shelf of 0.5 m by 0.2 m on each side.
    stands(shelf(0.5, "front"), "room/shelf", { x: -1.9 + 0.45, y: 0, z: -1.35 });
  });

  it("keeps declared areas free and inside the room", (): void => {
    const keepClear = (x: number) => [
      {
        id: "door",
        outline: { type: "rectangle", x, z: 0.5, width: 1, depth: 1 },
      } as const,
    ];
    const sofa = piece("sofa", SOFA, { type: "at", at: { x: 0, z: 0 } });
    compile({ ...room([piece("sofa", SOFA, { type: "wall", wall: "-z" })]), keepClear: keepClear(0) });
    compile({ ...room([sofa]), keepClear: keepClear(0) });
    const [inside] = refuse({
      ...room([piece("sofa", SOFA, { type: "at", at: { x: 0, z: 0.2 } })]),
      keepClear: keepClear(0),
    });
    assert.match(inside!.reason, /"sofa" enters the area "door"/);
    assert.ok(nclose(inside!.value as number, 0.2, 1e-9));
    const [outside] = refuse({ ...room([sofa]), keepClear: keepClear(1.5) });
    assert.equal(outside!.path, "entries.room.content.keepClear.door");
    const bounds: string =
      "give it a positive width and depth with x from -1.9 to 1.9 and z from -1.5 to 1.5, the useful room's bounds";
    assert.equal((outside as { fix: string }).fix, bounds);
    const [flat] = refuse({
      ...room([sofa]),
      keepClear: [
        {
          id: "door",
          outline: { type: "rectangle", x: 0, z: 0.5, width: 0, depth: 1 },
        },
      ],
    });
    assert.equal((flat as { fix: string }).fix, bounds);
  });

  it("refuses relations that name nothing, each other or a slope", (): void => {
    const on = (site: string): IAutoMovieEnvironmentRelation => ({
      type: "on",
      piece: "table",
      site,
    });
    const errors = refuse(
      room([
        piece("table", TABLE, { type: "at", at: { x: 0, z: 0 } }),
        piece("cup", CUP, on("side")),
        piece("book", CUP, on("slope")),
        piece("chair", CHAIR, { type: "beside", piece: "desk", side: "front" }),
        piece("shelf", SHELF, { type: "next", piece: "table" }),
        piece("sofa", SOFA, { type: "wall", wall: "north" }),
      ]),
    );
    assert.deepEqual(
      errors.map(({ path, value }) => [
        path.slice("entries.room.content.pieces.".length),
        value,
      ]),
      [
        ["chair.relation.piece", "desk"],
        ["shelf.relation.piece", "table"],
        ["cup.relation.site", "side"],
        ["book.relation.site", "slope"],
      ],
    );
    const [wall] = refuse(
      room([piece("sofa", SOFA, { type: "wall", wall: "north" })]),
    );
    assert.deepEqual("feasible" in wall! && wall.feasible, {
      kind: "alternatives",
      values: ["-z", "+x", "+z", "-x"],
    });
    const [circle] = refuse(
      room([
        piece("a", CHAIR, { type: "beside", piece: "b", side: "front" }),
        piece("b", CHAIR, { type: "beside", piece: "a", side: "front" }),
      ]),
    );
    assert.deepEqual(circle!.value, ["a", "b", "a"]);
  });

  it("refuses what reaches over the edge it lies on", (): void => {
    const [error] = refuse(
      room([
        piece("table", TABLE, { type: "at", at: { x: 0, z: 0 } }),
        piece("cup", CUP, {
          type: "on",
          piece: "table",
          site: "top",
          at: { x: 0.48, z: 0 },
        }),
      ]),
    );
    assert.ok(nclose(error!.value as number, -0.03, 1e-9), `${error!.value}`);
    assert.match(error!.reason, /"table\/top"/);
  });

  it("fills slots in order and says how many groups fit", (): void => {
    const rows = (
      count: number,
      rest: Partial<IAutoMovieEnvironmentFurnishing> = {},
      moves?: NonNullable<
        IAutoMovieEnvironmentFurnishing["rows"]
      >[number]["moves"],
    ): IAutoMovieEnvironmentFurnishing => ({
      type: "furnishing",
      room: { type: "size", width: 5, depth: 5 },
      rows: [
        {
          id: "desk",
          count,
          aisle: 1,
          pieces: [
            piece("table", TABLE, { type: "at", at: { x: 0, z: 0 } }),
            piece("cup", CUP, { type: "on", piece: "table", site: "top" }),
          ],
          ...(moves === undefined ? {} : { moves }),
        },
      ],
      ...rest,
    });
    // Boxes of 1 by 0.6 m step by 2 and 1.6 m from x = -1.5 and z = -1.5.
    const place = compile(rows(3));
    stands(place, "room/desk-1/table", { x: -1, y: 0, z: -1.2 });
    stands(place, "room/desk-2/table", { x: 1, y: 0, z: -1.2 });
    stands(place, "room/desk-3/table", { x: -1, y: 0, z: 0.4 });
    stands(place, "room/desk-3/cup", { x: -1, y: 0.5, z: 0.4 });

    const [full, ...none] = refuse(rows(5));
    assert.equal(none.length, 0);
    assert.equal(full!.path, "entries.room.content.rows.desk.count");
    assert.deepEqual("feasible" in full! && full.feasible, {
      kind: "range",
      minimum: 1,
      maximum: 4,
      unit: "",
    });
    compile(rows(4));

    // A free area takes the second slot, and a moved table its cup with it.
    const skipped = compile(
      rows(3, {
        keepClear: [
          {
            id: "door",
            outline: { type: "rectangle", x: 1.4, z: -2.5, width: 1, depth: 2 },
          },
        ],
      }),
    );
    stands(skipped, "room/desk-2/table", { x: -1, y: 0, z: 0.4 });
    const moved = compile(
      rows(2, {}, [
        {
          number: 1,
          piece: "table",
          relation: { type: "at", at: { x: 2, z: 2 }, heading: 0 },
        },
      ]),
    );
    stands(moved, "room/desk-1/cup", { x: 2, y: 0.5, z: 2 });
    stands(moved, "room/desk-2/table", { x: -1, y: 0, z: -1.2 });
    const twice = { number: 1, piece: "table", relation: { type: "at", at: { x: 2, z: 2 } } } as const;
    const [both] = refuse(rows(2, {}, [twice, twice]));
    assert.match(both!.reason, /two moves place "desk-1\/table"/);

    // A move into a wall names itself and the range that stays inside.
    const [away] = refuse(
      rows(2, {}, [
        twice,
        { number: 2, piece: "table", relation: { type: "at", at: { x: 2.5, z: 0 } } },
      ]),
    );
    assert.equal(
      away!.path,
      "entries.room.content.rows.desk.moves.1.relation.at.x",
    );
    assert.deepEqual("feasible" in away! && away.feasible, {
      kind: "range",
      minimum: -2,
      maximum: 2,
      unit: "m",
    });
    // Its axis is the field the author wrote, and its path still the relation.
    const [written] = refuse(
      rows(2, {}, [
        {
          number: 2,
          piece: "table",
          relation: { type: "at", at: { x: 2.5, z: 0 }, axis: "overrides.desk-2" },
        },
      ]),
    );
    assert.equal("axis" in written! && written.axis, "overrides.desk-2.x");
    assert.equal(
      written!.path,
      "entries.room.content.rows.desk.moves.0.relation.at.x",
    );

    // The lead goes by the group's name, also when it moves.
    const led = rows(2, {}, [twice]);
    const lead = (name: string) => ({
      ...led,
      rows: [{ ...led.rows![0]!, lead: name }],
    });
    const named = compile(lead("table"));
    stands(named, "room/desk-1", { x: 2, y: 0, z: 2 });
    stands(named, "room/desk-1/cup", { x: 2, y: 0.5, z: 2 });
    stands(named, "room/desk-2/top", { x: -1, y: 0.5, z: -1.2 });
    const [stranger] = refuse(lead("lamp"));
    assert.equal(stranger!.path, "entries.room.content.rows.desk.lead");
  });

  it("refuses a group whose own pieces meet before it looks for slots", (): void => {
    const errors = refuse({
      type: "furnishing",
      room: { type: "size", width: 9, depth: 9 },
      rows: [
        {
          id: "set",
          count: 2,
          aisle: 1,
          pieces: [
            piece("table", TABLE, { type: "at", at: { x: 0, z: 0 } }),
            piece("chair", CHAIR, { type: "at", at: { x: 0, z: 0.5 } }),
          ],
        },
      ],
    });
    assert.equal(errors.length, 1);
    assert.equal(
      errors[0]!.path,
      "entries.room.content.rows.set.pieces.chair.relation",
    );
  });

  it("stands in a building's room, off its flights", (): void => {
    const inside = (x: number): IAutoMovieEnvironmentFurnishing => ({
      type: "furnishing",
      room: { type: "room", room: "house/ground/hall" },
      pieces: [
        piece("sofa", SOFA, {
          type: "wall",
          wall: "+z",
          along: { align: "start" },
        }),
        piece("lamp", CUP, { type: "at", at: { x, z: 0 } }),
      ],
    });
    const memory = createEnvironmentMemory();
    const entries = (x: number): IAutoMovieEnvironmentEntry[] => [
      {
        id: "house",
        content: HOUSE,
        place: { offset: { x: 10, y: 0, z: 0 } },
      },
      { id: "room", content: inside(x) },
    ];
    const first = run(entries(0), memory);
    assert.ok(first.success, JSON.stringify(first, null, 2));
    // The free floor reaches from 0.1 to 5.9 m and from 0.1 to 3.9 m.
    stands(
      first.value,
      "room/sofa",
      { x: 10 + 5.9 - 1, y: 0, z: 3.9 - 0.5 },
      { x: 0, y: 0, z: -1 },
    );
    const second = run(entries(0.5), memory);
    assert.ok(second.success);
    assert.deepEqual(
      second.value.anchors["room/sofa"],
      first.value.anchors["room/sofa"],
    );
    assert.equal(
      second.value.builtEnvironments[0],
      first.value.builtEnvironments[0],
    );

    // The flight runs along the wall at z = 0.1 with a width of 0.8 m.
    const on = run(
      [
        entries(0)[0]!,
        {
          id: "room",
          content: {
            ...inside(0),
            pieces: [piece("sofa", SOFA, { type: "wall", wall: "-z" })],
          },
        },
      ],
      createEnvironmentMemory(),
    );
    assert.ok(!on.success);
    assert.match(on.errors[0]!.reason, /"sofa" enters the flight "stairs\.stair"/);
    const unknown = run(
      [
        entries(0)[0]!,
        {
          id: "room",
          content: {
            ...inside(0),
            room: { type: "room", room: "house/ground/attic" },
          },
        },
      ],
      createEnvironmentMemory(),
    );
    assert.ok(!unknown.success);
    assert.deepEqual(
      unknown.errors.map(({ path, value }) => [path, value]),
      [["entries.room.content.room.room", "house/ground/attic"]],
    );
  });

  it("shares one layout between equal rooms", (): void => {
    const content = () =>
      room([piece("sofa", SOFA, { type: "wall", wall: "-z" })]);
    const memory = createEnvironmentMemory();
    const result = run(
      [
        { id: "one", content: content() },
        {
          id: "two",
          content: content(),
          place: { offset: { x: 9, y: 0, z: 0 } },
        },
      ],
      memory,
    );
    assert.ok(result.success);
    assert.equal(memory.drafts.size, 1);
    assert.equal(new Set(result.value.stage.set.map(({ model }) => model)).size, 1);
    stands(result.value, "two/sofa", { x: 9, y: 0, z: -1 });
  });

  it("refuses non-finite at, gap and heading values", (): void => {
    const errors = refuse(
      room([
        piece("sofa", SOFA, { type: "wall", wall: "-z" }),
        piece("table", TABLE, {
          type: "beside",
          piece: "sofa",
          side: "front",
          gap: Number.NaN,
        }),
        piece("cup", CUP, {
          type: "on",
          piece: "table",
          site: "top",
          at: { x: Number.NaN, z: Number.POSITIVE_INFINITY },
          heading: Number.NEGATIVE_INFINITY,
        }),
        piece("lamp", CUP, {
          type: "at",
          at: { x: 0, z: 0 },
          heading: Number.POSITIVE_INFINITY,
        }),
      ]),
    );
    assert.deepEqual(
      errors.map(({ path, value }) => [
        path.slice("entries.room.content.pieces.".length),
        value,
      ]),
      [
        ["table.relation.gap", Number.NaN],
        ["cup.relation.heading", Number.NEGATIVE_INFINITY],
        ["cup.relation.at.x", Number.NaN],
        ["cup.relation.at.z", Number.POSITIVE_INFINITY],
        ["lamp.relation.heading", Number.POSITIVE_INFINITY],
      ],
    );
  });

  it("refuses a free space that states both width and minimumWidth", (): void => {
    const errors = refuse(
      room([
        {
          ...piece("sofa", SOFA, { type: "at", at: { x: 0, z: 0 } }),
          clear: [
            {
              name: "reach",
              side: "front",
              depth: 0.5,
              width: 1,
              minimumWidth: 0.8,
            },
          ],
        },
      ]),
    );
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.room.content.pieces.sofa.clear.reach.minimumWidth", 0.8]],
    );
  });

  it("refuses two keepClear areas with one name", (): void => {
    const errors = refuse({
      type: "furnishing",
      room: { type: "size", width: 3.8, depth: 3 },
      keepClear: [
        {
          id: "door",
          outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
        },
        {
          id: "door",
          outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
        },
      ],
    });
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.room.content.keepClear.door", "door"]],
    );
    assert.match(errors[0]!.reason, /two areas are named "door"/);
  });

  it("refuses a relation at with no point and a row move that is not at", (): void => {
    const errors = refuse({
      type: "furnishing",
      room: { type: "size", width: 5, depth: 5 },
      pieces: [
        piece("sofa", SOFA, {
          type: "at",
        } as unknown as IAutoMovieEnvironmentRelation),
      ],
      rows: [
        {
          id: "desk",
          count: 1,
          aisle: 1,
          pieces: [
            piece("table", TABLE, { type: "at", at: { x: 0, z: 0 } }),
          ],
          moves: [
            {
              number: 1,
              piece: "table",
              relation: {
                type: "wall",
                wall: "-z",
              } as unknown as IAutoMovieEnvironmentRelationAt,
            },
          ],
        },
      ],
    });
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [
        ["entries.room.content.pieces.sofa.relation.at", null],
        ["entries.room.content.rows.desk.moves.0.relation.type", "wall"],
      ],
    );
  });

  it("refuses an unknown room branch", (): void => {
    const errors = refuse({
      type: "furnishing",
      room: { type: "circle" } as unknown as IAutoMovieEnvironmentFurnishing["room"],
    });
    assert.deepEqual(
      errors.map(({ path, value }) => [path, value]),
      [["entries.room.content.room.type", "circle"]],
    );
  });

  it("places a piece on every side of another with each facing", (): void => {
    const host = piece("host", HOST, { type: "at", at: { x: 0, z: 0 } });
    const cases: readonly [
      side: "front" | "back" | "left" | "right",
      faces: "same" | "opposite" | "toward" | "away",
      at: IAutoMovieVector3,
      front: IAutoMovieVector3,
    ][] = [
      ["front", "same", { x: 0, y: 0, z: 0.85 }, { x: 0, y: 0, z: 1 }],
      ["front", "opposite", { x: 0, y: 0, z: 0.85 }, { x: 0, y: 0, z: -1 }],
      ["front", "toward", { x: 0, y: 0, z: 0.85 }, { x: 0, y: 0, z: -1 }],
      ["front", "away", { x: 0, y: 0, z: 0.85 }, { x: 0, y: 0, z: 1 }],
      ["back", "same", { x: 0, y: 0, z: -0.85 }, { x: 0, y: 0, z: 1 }],
      ["back", "opposite", { x: 0, y: 0, z: -0.85 }, { x: 0, y: 0, z: -1 }],
      ["back", "toward", { x: 0, y: 0, z: -0.85 }, { x: 0, y: 0, z: 1 }],
      ["back", "away", { x: 0, y: 0, z: -0.85 }, { x: 0, y: 0, z: -1 }],
      ["left", "same", { x: 1.45, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
      ["left", "opposite", { x: 1.45, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }],
      ["left", "toward", { x: 1.35, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }],
      ["left", "away", { x: 1.35, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }],
      ["right", "same", { x: -1.45, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
      ["right", "opposite", { x: -1.45, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }],
      ["right", "toward", { x: -1.35, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }],
      ["right", "away", { x: -1.35, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }],
    ];
    for (const [side, faces, at, front] of cases) {
      const place = compile({
        type: "furnishing",
        room: { type: "size", width: 10, depth: 10 },
        pieces: [
          host,
          piece("guest", GUEST, {
            type: "beside",
            piece: "host",
            side,
            gap: 0.25,
            faces,
          }),
        ],
      });
      stands(place, "room/guest", at, front);
    }
  });

  it("widens a free space to minimumWidth only when its side is narrower", (): void => {
    for (const clear of [
      { name: "reach", side: "front" as const, depth: 0.5, width: 0.9 },
      { name: "reach", side: "front" as const, depth: 0.5, minimumWidth: 0.9 },
    ]) {
      const place = compile(
        room([
          {
            ...piece("shelf", SHELF, {
              type: "wall",
              wall: "-z",
              along: { align: "start" },
              withClear: true,
            }),
            clear: [clear],
          },
        ]),
      );
      stands(place, "room/shelf", { x: -1.9 + 0.45, y: 0, z: -1.35 });
    }
    const narrower = compile(
      room([
        {
          ...piece("shelf", SHELF, {
            type: "wall",
            wall: "-z",
            along: { align: "start" },
            withClear: true,
          }),
          clear: [
            { name: "reach", side: "front", depth: 0.5, minimumWidth: 0.2 },
          ],
        },
      ]),
    );
    stands(narrower, "room/shelf", { x: -1.9 + 0.25, y: 0, z: -1.35 });
  });

  it("refuses invalid sides, facings, clear sides and span alignments", (): void => {
    const errors = refuse(
      room([
        {
          ...piece("sofa", SOFA, { type: "at", at: { x: 0, z: 0 } }),
          clear: [
            {
              name: "aisle",
              side: "up" as never,
              depth: 0.5,
            },
          ],
        },
        piece("chair", CHAIR, {
          type: "beside",
          piece: "sofa",
          side: "diagonal" as never,
          faces: "sideways" as never,
          along: { align: "tip" as never, own: "root" as never },
        }),
      ]),
    );
    assert.deepEqual(
      errors.map(({ path, value }) => [
        path.slice("entries.room.content.pieces.".length),
        value,
      ]),
      [
        ["sofa.clear.aisle.side", "up"],
        ["chair.relation.side", "diagonal"],
        ["chair.relation.faces", "sideways"],
        ["chair.relation.along.align", "tip"],
        ["chair.relation.along.own", "root"],
      ],
    );
  });
});

/** Where a frame stands and which way its front looks. */
function stands(
  place: IAutoMovieCompiledEnvironment,
  anchor: string,
  at: IAutoMovieVector3,
  front?: IAutoMovieVector3,
): void {
  const frame = place.anchors[anchor];
  assert.ok(frame !== undefined, `no anchor ${anchor}`);
  assert.ok(
    vclose(frame.translation, at, 1e-9),
    `${anchor} at ${JSON.stringify(frame.translation)}, not ${JSON.stringify(at)}`,
  );
  if (front === undefined) return;
  const looks = rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
  assert.ok(
    vclose(looks, front, 1e-9),
    `${anchor} looks along ${JSON.stringify(looks)}`,
  );
}

function room(
  pieces: readonly IAutoMovieEnvironmentPiece[],
): IAutoMovieEnvironmentFurnishing {
  return {
    type: "furnishing",
    room: { type: "size", width: 3.8, depth: 3 },
    pieces,
  };
}

function piece(
  id: string,
  model: IAutoMovieModel,
  relation: IAutoMovieEnvironmentRelation,
): IAutoMovieEnvironmentPiece {
  return { id, model: { type: "compiled", model }, relation };
}

/** A box on the floor about its origin. */
function box(
  id: string,
  width: number,
  height: number,
  depth: number,
  affordances: IAutoMovieAffordance[] = [],
): IAutoMovieModel {
  const region = triangulateRegion(
    [
      { x: -width / 2, y: -depth / 2 },
      { x: width / 2, y: -depth / 2 },
      { x: width / 2, y: depth / 2 },
      { x: -width / 2, y: depth / 2 },
    ],
    [],
    id,
  );
  assert.ok(region.success);
  return {
    ...buildEnvironmentSolid(id, id, { color: "#808080" }, [
      layEnvironmentPlate("solid", region.value, 0, height),
    ]),
    affordances,
  };
}

function surface(
  id: string,
  y: number,
  rotation: IAutoMovieQuaternion,
): IAutoMovieAffordance {
  return {
    id,
    kind: "surface",
    frame: {
      translation: { x: 0, y, z: 0 },
      rotation,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    width: 1,
    depth: 0.6,
  };
}

const SOFA: IAutoMovieModel = box("sofa", 2, 0.8, 1);
const HOST: IAutoMovieModel = box("host", 2, 0.5, 1);
const GUEST: IAutoMovieModel = box("guest", 0.4, 0.4, 0.2);
const SHELF: IAutoMovieModel = box("shelf", 0.5, 1.8, 0.3);
const CHAIR: IAutoMovieModel = box("chair", 0.5, 0.9, 0.5);
const CUP: IAutoMovieModel = box("cup", 0.1, 0.1, 0.1);
const TABLE: IAutoMovieModel = box("table", 1, 0.5, 0.6, [
  surface("top", 0.5, { x: 0, y: 0, z: 0, w: 1 }),
  surface("slope", 0.4, axisAngle({ x: 1, y: 0, z: 0 }, 20)),
]);

const HOUSE: IAutoMovieEnvironmentBuilding = {
  type: "building",
  wallThickness: 0.2,
  slabThickness: 0.1,
  finish: { color: "#c0c0c0" },
  levels: ["ground", "upper"].map((id) => ({
    id,
    height: 2.5,
    rooms: [
      {
        id: "hall",
        outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 },
      },
    ],
  })),
  stairs: [
    {
      id: "stair",
      from: { level: "ground", room: "hall" },
      to: { level: "upper", room: "hall" },
      run: { type: "going", from: { x: 1, z: 0.5 }, heading: 90, going: 0.25 },
      width: 0.8,
      steps: { count: 15 },
    },
  ],
};

function run(
  entries: IAutoMovieEnvironmentEntry[],
  memory: ReturnType<typeof createEnvironmentMemory>,
) {
  return compileEnvironment({ id: "yard", entries }, memory);
}

function compile(
  content: IAutoMovieEnvironmentFurnishing,
): IAutoMovieCompiledEnvironment {
  const result = run([{ id: "room", content }], createEnvironmentMemory());
  if (!result.success)
    assert.fail(
      result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"),
    );
  return result.value;
}

function refuse(
  content: IAutoMovieEnvironmentFurnishing,
): readonly IAutoMovieError[] {
  const result = run([{ id: "room", content }], createEnvironmentMemory());
  assert.ok(!result.success);
  return result.errors;
}
