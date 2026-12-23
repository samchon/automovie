import { FURNITURE_INPUTS } from "../executable/cases/internal/FURNITURE_INPUTS";
import { GYM_INPUTS } from "../executable/cases/internal/GYM_INPUTS";
import { environmentCompiler } from "../internal/test/archetypes/environmentCompiler";
import { environmentAnchor } from "../internal/test/archetypes/environmentAnchor";
import { requireArchetypeFixture } from "../internal/seeded-parameters/requireArchetypeFixture";
import { compileEnvironment } from "../internal/test/archetypes/compileEnvironment";
import assert from "node:assert/strict";
import { nclose, vclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentArea,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieEnvironmentRelationAt,
  IAutoMovieEnvironmentRoomSpaceSize,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeMoldedCrate } from "../models/props/container/AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";

const LAYOUT: AutoMovieArchetypeEnvironmentFurnishing.ILayoutWithAisle = { room: { type: "size", width: 8, depth: 6 }, aisle: 0.915 };
const LIVING_INPUTS = {
  coffeeHeight: 0.43,
  coffeeMass: 12,
  sofa: FURNITURE_INPUTS.seat.sofa,
  armchair: FURNITURE_INPUTS.seat.armchair,
  bookcaseMass: FURNITURE_INPUTS.storage.bookcase.mass,
  tableGap: 0.45,
} as const;
const KITCHEN_INPUTS = {
  counterLength: 1.8,
  counterMass: 65,
  counterHeight: 0.914,
  cooks: 1,
} as const;
const BEDROOM_INPUTS = {
  bed: "double",
  chestGap: 0.1,
  bedThickness: FURNITURE_INPUTS.bed.double.thickness,
  bedMass: FURNITURE_INPUTS.bed.double.mass,
  wardrobe: FURNITURE_INPUTS.storage.wardrobe,
  chest: FURNITURE_INPUTS.storage.chest,
} as const;
const OFFICE_INPUTS = {
  deskLength: 1.4,
  deskMass: 28,
  chair: FURNITURE_INPUTS.seat.office,
  filing: FURNITURE_INPUTS.storage.filingCabinet,
  bookcaseMass: FURNITURE_INPUTS.storage.bookcase.mass,
} as const;
const CAFE_INPUTS = {
  counterMass: 62,
  tableMass: 34,
  chairMass: FURNITURE_INPUTS.seat.dining.mass,
} as const;

type Kit = ReturnType<
  typeof AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit
>;

function roles(furnishing: IAutoMovieEnvironmentFurnishing): string[] {
  return (furnishing.pieces ?? []).map(
    ({ id }: IAutoMovieEnvironmentPiece): string => id,
  );
}

describe("AutoMovieArchetypeEnvironmentFurnishing", (): void => {
  test("each kit stands the roles its documentation names", (): void => {
    assert.deepEqual(
      roles(
        AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 34, column: 9 }, { ...LAYOUT, ...KITCHEN_INPUTS }, 1),
      ),
      ["refrigerator", "counter-1", "range", "counter-2"],
    );
    assert.deepEqual(
      roles(
        AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 40, column: 9 }, { ...LAYOUT, ...BEDROOM_INPUTS }, 1),
      ),
      ["bed", "wardrobe", "chest"],
    );
    assert.deepEqual(
      roles(
        AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 46, column: 9 }, { ...LAYOUT, ...LIVING_INPUTS }, 1),
      ),
      ["sofa", "coffee", "armchair-left", "armchair-right", "bookcase"],
    );
  });

  test("the compiler furnishes every kit's room, and stands both armchairs about the table", (): void => {
    for (const [name, kit] of Object.entries({
      cafe: AutoMovieArchetypeEnvironmentFurnishing.cafeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 54, column: 13 },
        { ...CAFE_INPUTS, ...LAYOUT, tables: 2 },
        1,
      ),
      office: AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 58, column: 15 },
        { ...OFFICE_INPUTS, ...LAYOUT, desks: 2 },
        1,
      ),
      gym: AutoMovieArchetypeEnvironmentFurnishing.gymKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 62, column: 12 },
        { ...LAYOUT, bench: GYM_INPUTS.bench, dumbbell: GYM_INPUTS.dumbbell, stations: 2 },
        1,
      ),
      bedroom: AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 66, column: 16 }, { ...LAYOUT, ...BEDROOM_INPUTS }, 1),
      kitchen: AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 67, column: 16 }, { ...LAYOUT, ...KITCHEN_INPUTS }, 1),
      living: AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 68, column: 15 }, { ...LAYOUT, ...LIVING_INPUTS }, 1),
    })) {
      const placed = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 83, column: 22 },
        id: name,
        entries: [{ id: "room", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 85, column: 33 }, content: kit }],
      });
      assert.ok(placed.success, `${name}: ${JSON.stringify(placed)}`);
      assert.equal(
        requireArchetypeFixture(environmentCompiler.environment.props(placed.value)).length,
        placed.value.placements.length,
        `${name} stands props`,
      );
      const at = (role: string, ...anchors: string[]) =>
        environmentAnchor(placed.value, "room", role, ...anchors).position;
      if (name === "living") {
        const [left, right] = [at("armchair-left"), at("armchair-right")];
        assert.ok(left.x < 0, "the left armchair stands toward -X");
        assert.ok(nclose(left.x + right.x, 0, 1e-9), "they stand about the sofa");
      }
      // The documented contacts of a group go by the group's name.
      if (name === "cafe") at("table-1", "stack"), at("table-2", "chair-near", "seat");
      if (name === "office") at("desk-1", "chair", "seat");
      if (name === "gym") {
        at("bench-1", "seat");
        at("bench-1", "dumbbell-left", "grip");
        assert.ok(at("bench-1", "dumbbell-left").x > at("bench-1").x);
        assert.ok(nclose(at("bench-1", "dumbbell-left").z, at("bench-1").z, 1e-9));
      }
    }
  });

  test("the compiler refuses negative spacing, invalid rooms and undersized aisles", (): void => {
    const paths = (kit: Kit): string[] => {
      const result = compileEnvironment({
        location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 106, column: 22 },
        id: "house",
        seed: 1,
        entries: [{
          id: "room",
          type: "place",
          location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 111, column: 11 },
          content: kit,
        }],
      });
      assert.ok(!result.success);
      return result.errors.map(({ path }) => path);
    };
    const living = paths(AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 115, column: 26 }, { ...LIVING_INPUTS,
      room: { type: "size", width: 0, depth: 6 },
      tableGap: -1,
    }));
    assert.ok(living.some((path) => path.endsWith(".room.width")));
    assert.ok(living.some((path) => path.endsWith(".coffee.relation.gap")));
    assert.deepEqual(paths(AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 121, column: 28 }, {
      ...LAYOUT,
      ...BEDROOM_INPUTS,
      chestGap: -0.1,
    })), ["$.entries.room.content.pieces.chest.relation.gap"]);
    // A gym lays its stations in a row that uses the aisle.
    const gym = (layout: AutoMovieArchetypeEnvironmentFurnishing.ILayoutWithAisle): string[] => {
      const placed = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 137, column: 22 },
        id: "house",
        entries: [
          {
            id: "room",
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 142, column: 13 }, content: AutoMovieArchetypeEnvironmentFurnishing.gymKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 132, column: 148 }, { ...layout, bench: GYM_INPUTS.bench, dumbbell: GYM_INPUTS.dumbbell, stations: 1 }, 1),
          },
        ],
      });
      assert.ok(!placed.success, "admitted");
      return placed.errors.map(({ path }) => path);
    };
    assert.deepEqual(gym({ room: { type: "size", width: 0, depth: 6 }, aisle: 0.915 }), [
      "$.entries.room.content.room.width",
    ]);
    assert.deepEqual(gym({ ...LAYOUT, aisle: 0 }), [
      "$.entries.room.content.rows.bench.aisle",
    ]);
  });

  test("an override moves the coffee table alone, and the cabinet stands its overhang from the corner", (): void => {
    const compile = (kit: Kit) => {
      const placed = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 161, column: 22 },
        id: "house",
        entries: [{ id: "room", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 163, column: 33 }, content: kit }],
      });
      assert.ok(placed.success, JSON.stringify(placed));
      return placed.value;
    };
    const living = (overrides?: IAutoMovieEnvironmentFurnishing["overrides"]) =>
      compile(
        AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 158, column: 9 },
          { ...LIVING_INPUTS, ...LAYOUT, overrides },
          1,
        ),
      );
    const moved = living({ coffee: { type: "at", at: { x: 2.5, z: 2 }, heading: 90 } });
    assert.deepEqual(
      environmentAnchor(moved, "room", "armchair-left"),
      environmentAnchor(living(), "room", "armchair-left"),
    );
    assert.equal(environmentAnchor(moved, "room", "coffee").position.x, 2.5);

    const office = compile(
      AutoMovieArchetypeEnvironmentFurnishing.officeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 171, column: 7 },
        { ...OFFICE_INPUTS, ...LAYOUT, desks: 1 },
        1,
      ),
    );
    // The clear floor of 0.76 m starts at the corner, with the cabinet in its middle.
    assert.ok(
      nclose(environmentAnchor(office, "room", "filing").position.z, 3 - 0.38, 1e-9),
      `${environmentAnchor(office, "room", "filing").position.z}`,
    );
  });

  test("a furnished room keeps its relations, clearances and refusals", (): void => {
    const box = (
      id: string,
      width: number,
      depth: number,
      underside: number = 0,
    ): IAutoMovieModelDeclaration => ({
      type: "model",
      location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 198, column: 7 },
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
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 253, column: 7 },
        id: "house",
        entries: [
          {
            id: "room",
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 258, column: 13 }, content: AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
                room: LAYOUT.room,
                ...params,
              }),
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
      requireArchetypeFixture(environmentCompiler.environment.supportReport(placed.value))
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
    assert.ok(!entered.success);
    assert.match(entered.errors[0]!.reason, /"plant" enters the free space "left" of "sofa"/);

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
    const refused = compile({
      pieces: [
        early,
        late(0),
        { id: "other", model: table, relation: { type: "next", piece: "late", gap: -1, minimumGap: 0 } },
        { id: "none", model: table, relation: { type: "next", piece: "gone", elevation: -1 } },
      ],
    });
    assert.ok(!refused.success);
    assert.deepEqual(
      refused.errors.map(({ path }) => path),
      ["early.relation.gap", "none.relation.elevation", "none.relation.piece", "other.relation.gap"].map(
        (path) => `$.entries.room.content.pieces.${path}`,
      ),
    );
    const beyond = compile({ pieces: [late(-1)] });
    assert.ok(!beyond.success);
    assert.match(beyond.errors[0]!.reason, /"late" lies outside the room/);

    // An override stands in for the relation, whatever that says.
    const free = compile({
      pieces: [early],
      overrides: { early: { type: "at", at: { x: 1, z: 1 }, heading: 0 } },
    });
    assert.ok(free.success);
    assert.equal(environmentAnchor(free.value, "room", "early").position.x, 1);
  });

  test("an override of one chair of a group stands it at the stated origin and leaves the other groups", (): void => {
    const cafe = (overrides?: IAutoMovieEnvironmentFurnishing["overrides"]) =>
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 340, column: 7 },
        id: "house",
        entries: [
          {
            id: "room",
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 345, column: 13 }, content: AutoMovieArchetypeEnvironmentFurnishing.cafeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 317, column: 148 },
                { ...CAFE_INPUTS, ...LAYOUT, tables: 2, overrides },
                1,
              ),
          },
        ],
      });
    const plain = cafe();
    assert.ok(plain.success, JSON.stringify(plain));
    const moved = cafe({ "table-2/chair-near": { type: "at", at: { x: 3, z: 2 }, heading: 90 } });
    assert.ok(moved.success, JSON.stringify(moved));
    const chair = environmentAnchor(moved.value, "room", "table-2", "chair-near").position;
    assert.ok(nclose(chair.x, 3, 1e-9) && nclose(chair.z, 2, 1e-9), JSON.stringify(chair));
    for (const role of [["table-1"], ["table-1", "chair-near"], ["table-1", "chair-far"]] as const)
      assert.ok(
        vclose(
          environmentAnchor(moved.value, "room", ...role).position,
          environmentAnchor(plain.value, "room", ...role).position,
          1e-9,
        ),
        role.join("/"),
      );
    const refused = cafe({ "table-3": { type: "at", at: { x: 0, z: 0 }, heading: 0 } });
    assert.ok(!refused.success, "admitted");
    assert.deepEqual(
      refused.errors.map(({ path }) => path),
      ['$.entries.room.content.overrides["table-3"]'],
    );
    const [error] = refused.errors;
    assert.ok(error !== undefined && error.domain === "compiler");
    assert.match(error.reason, /no piece is named "table-3"/);
    assert.deepEqual(error.feasible, {
      kind: "alternatives",
      values: [
        "counter",
        "table-1",
        "table-1/chair-near",
        "table-1/chair-far",
        "table-2",
        "table-2/chair-near",
        "table-2/chair-far",
      ],
    });
  });

  test("a crate stood in a kept-clear swing, beyond a wall or in a floor kept clear is refused", (): void => {
    const made = AutoMovieArchetypeMoldedCrate.create({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 363, column: 18 } }, 1021);
    const crate = (layout: Partial<AutoMovieArchetypeEnvironmentFurnishing.ILayout>, at: { x: number; z: number }) => {
      const kit = AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
        room: { type: "size", width: 6, depth: 6 },
        ...layout,
        overrides: { crate: { type: "at", at, heading: 0 } },
        pieces: [{ id: "crate", model: made, relation: { type: "at", at: { x: 2, z: 2 } } }],
      });
      const placed = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 410, column: 22 },
        id: "home",
        entries: [{ id: "room", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 412, column: 33 }, content: kit }],
      });
      return placed.success
        ? { stage: "placed" }
        : { stage: "compile", errors: placed.errors.map(({ reason }) => reason) };
    };
    const swing: IAutoMovieEnvironmentArea[] = [{ id: "swing", outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 } }];
    // Clear of the swing, the crate stands.
    assert.deepEqual(crate({ keepClear: swing }, { x: 2, z: 2 }), {
      stage: "placed",
    });
    const refused = (
      result: ReturnType<typeof crate>,
      pattern: RegExp,
    ): void => {
      assert.equal(result.stage, "compile");
      assert.equal(result.errors?.length, 1);
      assert.match(String(result.errors![0]), pattern);
    };
    refused(
      crate({ keepClear: swing }, { x: 0.1, z: 0.2 }),
      /"crate" enters the area "swing", which stays free, by [\d.]+ m/,
    );
    refused(crate({}, { x: 5, z: 0 }), /"crate" lies outside the room/);
    refused(
      crate(
        {
          room: { type: "size", width: 1.5, depth: 1.5 },
          keepClear: [{ id: "floor", outline: { type: "rectangle", x: -0.75, z: -0.75, width: 1.5, depth: 1.5 } }],
        },
        { x: 0, z: 0 },
      ),
      /"crate" enters the area "floor", which stays free, by [\d.]+ m/,
    );
    refused(
      crate({ keepClear: [{ id: "bad", outline: { type: "rectangle", x: 2.5, z: 0, width: 1, depth: 1 } }] }, { x: 2, z: 2 }),
      /the area "bad" reaches out of the room/,
    );
  });

  test("a cafe asked for a table over its room's capacity names the count that fits, and that count furnishes", (): void => {
    const room: IAutoMovieEnvironmentRoomSpaceSize = { type: "size", width: 8, depth: 7 };
    const compile = (tables: number) =>
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 455, column: 7 },
        id: "bistro",
        entries: [
          {
            id: "cafe",
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 460, column: 13 }, content: AutoMovieArchetypeEnvironmentFurnishing.cafeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 427, column: 148 },
                { ...CAFE_INPUTS, room, aisle: 0.915, tables },
                1,
              ),
          },
        ],
      });
    const crowded = compile(50);
    assert.ok(!crowded.success);
    assert.equal(crowded.errors.length, 1);
    const error = crowded.errors[0];
    assert.ok(error?.domain === "compiler");
    assert.ok(error.path.endsWith("rows.table.count"));
    assert.equal(error.value, 50);
    assert.ok(error.feasible?.kind === "range");
    const fits = error.feasible.maximum!;
    assert.ok(fits >= 1);
    assert.equal(error.feasible.minimum, 1);
    const over = compile(fits + 1);
    assert.ok(!over.success);
    const placed = compile(fits);
    assert.ok(placed.success, JSON.stringify(placed));
    assert.ok(environmentAnchor(placed.value, "cafe", `table-${fits}`));
  });

  test("a room turned a quarter about the vertical carries its furniture with it", (): void => {
    const kit = AutoMovieArchetypeEnvironmentFurnishing.cafeKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 453, column: 17 },
      { ...CAFE_INPUTS,
        room: { type: "size", width: 10, depth: 10 },
        aisle: 0.915,
        tables: 2,
      },
      1,
    );
    const compile = (place?: {
      offset: { x: number; y: number; z: number };
      turn: { x: number; y: number; z: number; w: number };
    }) => {
      const placed = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 499, column: 22 },
        id: "facility",
        entries: [{ id: "cafe", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 501, column: 33 }, content: kit, place }],
      });
      assert.ok(placed.success, JSON.stringify(placed));
      return placed.value;
    };
    const flat = compile();
    const turned = compile({
      offset: { x: 10, y: 2, z: 4 },
      turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    });
    for (const role of [
      ["table-1"],
      ["table-2"],
      ["table-1", "chair-near"],
      ["counter"],
    ] as const) {
      const a = environmentAnchor(flat, "cafe", ...role).position;
      const b = environmentAnchor(turned, "cafe", ...role).position;
      // A quarter about +Y carries room X to world -Z and room Z to world +X.
      assert.ok(nclose(b.x, 10 + a.z, 1e-9), `${role} x ${b.x} from ${a.z}`);
      assert.ok(nclose(b.z, 4 - a.x, 1e-9), `${role} z ${b.z} from ${a.x}`);
      assert.ok(nclose(b.y, 2 + a.y, 1e-9), `${role} y`);
    }
  });

  test("a kit override that overlaps keepClear names the nearest clear origin, leaves the room with a range, or finds no clear origin", (): void => {
    const compile = (
      overrides: IAutoMovieEnvironmentFurnishing["overrides"],
      layout: Partial<AutoMovieArchetypeEnvironmentFurnishing.ILayout> = {},
    ) =>
      compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 531, column: 7 },
        id: "house",
        entries: [
          {
            id: "room",
            type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 536, column: 13 }, content: AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 501, column: 148 },
                { ...LIVING_INPUTS,
                  ...LAYOUT,
                  ...layout,
                  overrides,
                },
                1,
              ),
          },
        ],
      });
    const archetype = (result: ReturnType<typeof compile>) => {
      assert.ok(!result.success);
      return result.errors;
    };
    // The coffee table stood in the swing the room keeps clear.
    const swing: IAutoMovieEnvironmentArea[] = [{ id: "swing", outline: { type: "rectangle", x: 1, z: 1, width: 1.5, depth: 1.5 } }];
    const blocked = archetype(
      compile({ coffee: { type: "at", at: { x: 1.6, z: 1.7 }, heading: 0 } }, { keepClear: swing }),
    );
    assert.equal(blocked.length, 1);
    assert.ok(blocked[0]!.path.endsWith("overrides.coffee"));
    const match = blocked[0]!.fix.match(
      /^move its origin to x (\S+), z (\S+), the nearest clear origin at this heading$/,
    );
    assert.ok(match, blocked[0]!.fix);
    // Compiling again with that origin succeeds.
    const again = compile(
      { coffee: { type: "at", at: { x: Number(match[1]), z: Number(match[2]) }, heading: 0 } },
      { keepClear: swing },
    );
    assert.ok(again.success, JSON.stringify(again));

    // Beyond the wall the origin range that keeps the piece inside is given.
    const outside = archetype(compile({ coffee: { type: "at", at: { x: 9, z: 0 }, heading: 0 } }));
    assert.equal(outside.length, 1);
    assert.equal(outside[0]!.path, "$.entries.room.content.overrides.coffee.at.x");
    assert.equal(outside[0]!.feasible?.kind, "range");
    if (outside[0]!.feasible?.kind === "range") {
      assert.equal(outside[0]!.feasible.unit, "m");
      assert.ok(outside[0]!.feasible.minimum! < outside[0]!.feasible.maximum!);
      assert.ok(outside[0]!.feasible.maximum! <= 4, "inside the 8 m room");
    }

    // With the whole floor kept clear, no origin exists.
    const full = archetype(
      compile(
        { coffee: { type: "at", at: { x: 0, z: 0 }, heading: 0 } },
        {
          keepClear: [{ id: "floor", outline: { type: "rectangle", x: -4, z: -3, width: 8, depth: 6 } }],
        },
      ),
    );
    assert.ok(
      full.some(({ fix }) =>
        fix.includes(
          "turn it, free some of the floor or enlarge the room, because no clear origin exists in the room at this heading",
        ),
      ),
      JSON.stringify(full.map(({ fix }) => fix)),
    );
  });

  test("an override names a piece the kit furnishes, and any other name is refused with the roles that may be named", (): void => {
    const at: IAutoMovieEnvironmentRelationAt = { type: "at", at: { x: 0, z: 0 }, heading: 0 };
    const kits: [string, (overrides: Record<string, typeof at>) => Kit, string[]][] = [
      [
        "kitchen",
        (overrides) => AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 569, column: 24 }, { ...KITCHEN_INPUTS,  ...LAYOUT, overrides }),
        ["refrigerator", "counter-1", "range", "counter-2"],
      ],
      [
        "bedroom",
        (overrides) => AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 574, column: 24 }, { ...BEDROOM_INPUTS, ...LAYOUT, overrides }),
        ["bed", "wardrobe", "chest"],
      ],
      [
        "living room",
        (overrides) => AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 579, column: 24 }, { ...LIVING_INPUTS, ...LAYOUT, overrides }),
        ["sofa", "coffee", "armchair-left", "armchair-right", "bookcase"],
      ],
    ];
    for (const [name, kit, expected] of kits) {
      assert.equal(kit({ [expected[0]!]: at }).type, "furnishing");
      const placed = compileEnvironment({ location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 625, column: 22 },
        id: "house",
        seed: 1,
        entries: [{ id: "room", type: "place", location: { file: "src/environments/AutoMovieArchetypeEnvironmentFurnishing.test.ts", line: 627, column: 33 }, content: kit({ "no-such-piece": at }) }],
      });
      assert.ok(!placed.success, `${name} admitted`);
      assert.deepEqual(
        placed.errors.map(({ path }) => path),
        ['$.entries.room.content.overrides["no-such-piece"]'],
        name,
      );
      const [refused] = placed.errors;
      assert.ok(refused !== undefined && refused.domain === "compiler", name);
      assert.deepEqual(
        refused.feasible,
        { kind: "alternatives", values: expected },
        name,
      );
    }
  });
});
