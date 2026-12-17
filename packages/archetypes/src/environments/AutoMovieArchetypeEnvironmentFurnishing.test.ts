import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieFurnishingLayout,
  IAutoMovieModel,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironmentFurnishing } from "./AutoMovieArchetypeEnvironmentFurnishing";

const LAYOUT: IAutoMovieFurnishingLayout = { room: { width: 8, depth: 6 } };

/** The only finding of a refused kit. */
function refusal(
  result: AutoMovieArchetypeEnvironmentFurnishing.Result,
): IAutoMovieArchetypeError {
  assert.ok(!result.success, "the kit refuses");
  assert.equal(result.errors.length, 1);
  const [error] = result.errors;
  assert.ok(error !== undefined && error.domain === "archetype");
  return error;
}

/** What a kit furnishes, which must stand. */
function furnished(
  result: AutoMovieArchetypeEnvironmentFurnishing.Result,
): IAutoMovieEnvironmentFurnishing {
  assert.ok(result.success, "the kit furnishes");
  return result.value;
}

function roles(furnishing: IAutoMovieEnvironmentFurnishing): string[] {
  return (furnishing.pieces ?? []).map(
    ({ id }: IAutoMovieEnvironmentPiece): string => id,
  );
}

describe("AutoMovieArchetypeEnvironmentFurnishing", (): void => {
  test("each kit stands the roles its documentation names", (): void => {
    assert.deepEqual(
      roles(furnished(AutoMovieArchetypeEnvironmentFurnishing.kitchenKit(LAYOUT, 1))),
      ["refrigerator", "counter-1", "range", "counter-2"],
    );
    assert.deepEqual(
      roles(furnished(AutoMovieArchetypeEnvironmentFurnishing.bedroomKit(LAYOUT, 1))),
      ["bed", "wardrobe", "chest"],
    );
    assert.deepEqual(
      roles(furnished(AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(LAYOUT, 1))),
      ["sofa", "coffee", "armchair-left", "armchair-right", "bookcase"],
    );
  });

  test("the compiler furnishes every kit's room, and stands both armchairs about the table", (): void => {
    for (const [name, kit] of Object.entries({
      cafe: AutoMovieArchetypeEnvironmentFurnishing.cafeKit({ ...LAYOUT, tables: 2 }, 1),
      office: AutoMovieArchetypeEnvironmentFurnishing.officeKit({ ...LAYOUT, desks: 2 }, 1),
      gym: AutoMovieArchetypeEnvironmentFurnishing.gymKit({ ...LAYOUT, stations: 2 }, 1),
      bedroom: AutoMovieArchetypeEnvironmentFurnishing.bedroomKit(LAYOUT, 1),
      kitchen: AutoMovieArchetypeEnvironmentFurnishing.kitchenKit(LAYOUT, 1),
      living: AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(LAYOUT, 1),
    })) {
      const placed = AutoMovieCoreEnvironmentCompiler.compile({
        id: name,
        entries: [{ id: "room", content: furnished(kit) }],
      });
      assert.ok(placed.success, `${name}: ${JSON.stringify(placed)}`);
      assert.equal(
        placed.value.runtime.props.length,
        placed.value.stage.set.length,
        `${name} stands props`,
      );
      const at = (role: string) =>
        placed.value.anchors[`room/${role}`]!.translation;
      if (name === "living") {
        const [left, right] = [at("armchair-left"), at("armchair-right")];
        assert.ok(left.x < 0, "the left armchair stands toward -X");
        assert.ok(nclose(left.x + right.x, 0, 1e-9), "they stand about the sofa");
      }
      // The documented contacts of a group go by the group's name.
      if (name === "cafe") at("table-1/stack"), at("table-2/chair-near/seat");
      if (name === "office") at("desk-1/chair/seat");
      if (name === "gym") {
        at("bench-1/seat");
        at("bench-1/dumbbell-left/grip");
        assert.ok(at("bench-1/dumbbell-left").x > at("bench-1").x);
        assert.ok(nclose(at("bench-1/dumbbell-left").z, at("bench-1").z, 1e-9));
      }
    }
  });

  test("a kit refuses a room, an aisle or a gap without size, and every mistake at once", (): void => {
    const paths = (
      result: AutoMovieArchetypeEnvironmentFurnishing.Result,
    ): string[] => {
      assert.ok(!result.success);
      return result.errors.map(({ path }) => path);
    };
    assert.deepEqual(
      paths(
        AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({
          room: { width: 0, depth: 6 },
          tableGap: -1,
        }),
      ),
      ["$input.tableGap", "$input.room"],
    );
    assert.deepEqual(
      paths(
        AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({
          ...LAYOUT,
          aisle: 0,
          chestGap: -0.1,
        }),
      ),
      ["$input.chestGap", "$input.room"],
    );
  });

  test("an override moves the coffee table alone, and the cabinet stands its overhang from the corner", (): void => {
    const compile = (result: AutoMovieArchetypeEnvironmentFurnishing.Result) => {
      const placed = AutoMovieCoreEnvironmentCompiler.compile({
        id: "house",
        entries: [{ id: "room", content: furnished(result) }],
      });
      assert.ok(placed.success, JSON.stringify(placed));
      return placed.value;
    };
    const living = (overrides?: IAutoMovieFurnishingLayout["overrides"]) =>
      compile(
        AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit(
          { ...LAYOUT, overrides },
          1,
        ),
      ).anchors;
    const moved = living({ coffee: { at: { x: 2.5, z: 2 }, heading: 90 } });
    assert.deepEqual(
      moved["room/armchair-left"],
      living()["room/armchair-left"],
    );
    assert.equal(moved["room/coffee"]!.translation.x, 2.5);

    const office = compile(
      AutoMovieArchetypeEnvironmentFurnishing.officeKit({ ...LAYOUT, desks: 1 }, 1),
    );
    // The clear floor of 0.76 m starts at the corner, with the cabinet in its middle.
    assert.ok(
      nclose(office.anchors["room/filing"]!.translation.z, 3 - 0.38, 1e-9),
      `${office.anchors["room/filing"]!.translation.z}`,
    );
  });

  test("a furnished room keeps its relations, clearances and refusals", (): void => {
    const box = (
      id: string,
      width: number,
      depth: number,
      underside: number = 0,
    ): IAutoMovieModel => ({
      id,
      name: null,
      origin: "generated",
      parts: [
        {
          id: "body",
          name: null,
          material: null,
          attachedBone: null,
          geometry: {
            type: "primitive",
            shape: { type: "box", width, height: 1, depth },
          },
          transform: {
            translation: { x: 0, y: underside + 0.5, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
      skeleton: null,
      body: null,
      materials: [],
      asset: null,
    });
    const sofa = box("sofa", 2, 1);
    const table = box("table", 1, 0.6);
    const pieces = {
      sofa: {
        model: sofa,
        place: { kind: "wall", wall: "-z", offset: 1 },
        clear: [{ side: "left", depth: 0.5, width: 1 }],
      },
      lamp: {
        model: table,
        place: { kind: "wall", wall: "-z", after: "sofa", gap: 0.1 },
      },
      mirror: {
        model: box("mirror", 0.5, 0.1, 1.2),
        place: { kind: "wall", wall: "+x", offset: 2 },
      },
      coffee: {
        model: table,
        place: { kind: "facing", target: "sofa", distance: 0.4, offset: 0.2 },
        clear: [{ depth: 0.2 }],
      },
      stool: { model: table, place: { kind: "at", at: { x: 2, z: 2 }, heading: 90 } },
    } satisfies AutoMovieArchetypeEnvironmentFurnishing.IFurnishedRoomParams["pieces"];
    const compile = (
      params: Omit<AutoMovieArchetypeEnvironmentFurnishing.IFurnishedRoomParams, "room">,
    ) =>
      AutoMovieCoreEnvironmentCompiler.compile({
        id: "house",
        entries: [
          {
            id: "room",
            content: furnished(
              AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
                ...LAYOUT,
                ...params,
              }),
            ),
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
      const { translation } = placed.value.anchors[`room/${role}`]!;
      assert.ok(
        nclose(translation.x, x, 1e-9) &&
          nclose(translation.y, y, 1e-9) &&
          nclose(translation.z, z, 1e-9),
        `${role} at ${JSON.stringify(translation)}`,
      );
    }
    assert.deepEqual(
      placed.value.support
        .filter(({ status }) => status === "wall-borne")
        .map(({ node, support }) => [node, support]),
      [
        ["house/room/sofa", "house/room/walls/-z"],
        ["house/room/lamp", "house/room/walls/-z"],
        ["house/room/mirror", "house/room/walls/+x"],
      ],
    );

    // The left of who faces the sofa is its local -X, so only there it is free.
    const near = (x: number) =>
      compile({
        pieces: { sofa: pieces.sofa, plant: { model: box("plant", 0.2, 0.2), place: { kind: "at", at: { x, z: -2.5 } } } },
      });
    assert.ok(near(-0.85).success);
    const entered = near(-3.2);
    assert.ok(!entered.success);
    assert.match(entered.errors[0]!.reason, /"plant" enters the free space "left" of "sofa"/);

    const refused = AutoMovieArchetypeEnvironmentFurnishing.furnishedRoom({
      ...LAYOUT,
      pieces: {
        early: { model: table, place: { kind: "facing", target: "late", distance: -1 } },
        late: { model: table, place: { kind: "wall", wall: "-z", gap: 1 } },
        other: { model: table, place: { kind: "wall", wall: "+z", after: "late", offset: 1 } },
        none: { model: table, place: { kind: "wall", wall: "+z", after: "gone", elevation: -1 } },
      },
    });
    assert.ok(!refused.success);
    assert.deepEqual(
      refused.errors.map(({ path }) => path),
      [
        "early.place.distance",
        "early.place.target",
        "late.place.gap",
        "other.place.offset",
        "other.place.after",
        "none.place.elevation",
        "none.place.after",
      ].map((path) => `$input.${path}`),
    );

    // An override stands in for the relation, whatever that says.
    const free = compile({
      pieces: { early: { model: table, place: { kind: "facing", target: "late", distance: -1 } } },
      overrides: { early: { at: { x: 1, z: 1 } } },
    });
    assert.ok(free.success);
    assert.equal(free.value.anchors["room/early"]!.translation.x, 1);
  });

  test("a kitchen serves one or two cooks and refuses any other count", (): void => {
    for (const cooks of [1, 2] as const)
      furnished(AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ ...LAYOUT, cooks }));
    const refused = refusal(
      AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({
        ...LAYOUT,
        cooks: 3 as 1,
      }),
    );
    assert.equal(refused.axis, "cooks");
    assert.equal(refused.value, 3);
    assert.deepEqual(refused.feasible, {
      kind: "range",
      minimum: 1,
      maximum: 2,
      unit: "",
    });
  });

  test("an override of one chair of a group stands it elsewhere and leaves the other groups", (): void => {
    const cafe = (overrides: IAutoMovieFurnishingLayout["overrides"]) =>
      AutoMovieArchetypeEnvironmentFurnishing.cafeKit({
        ...LAYOUT,
        tables: 2,
        overrides,
      });
    const [row] = furnished(
      cafe({ "table-2/chair-near": { at: { x: 1, z: 2 }, heading: 90 } }),
    ).rows!;
    assert.deepEqual(row!.moves, [
      {
        number: 2,
        piece: "chair-near",
        relation: { type: "at", at: { x: 1, z: 2 }, heading: 90, elevation: 0 },
      },
    ]);
    const [lead] = furnished(cafe({ "table-1": { at: { x: 1, z: 2 } } })).rows!;
    assert.equal(lead!.moves![0]!.piece, "table");
    const refused = refusal(cafe({ "table-3": { at: { x: 0, z: 0 } } }));
    assert.equal(refused.axis, "overrides.table-3");
    assert.deepEqual(refused.feasible, {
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

  test("an override names a piece the kit furnishes, and any other name is refused with the roles that may be named", (): void => {
    const at = { at: { x: 0, z: 0 } };
    const kits: [string, (overrides: Record<string, typeof at>) => AutoMovieArchetypeEnvironmentFurnishing.Result, string[]][] = [
      [
        "kitchen",
        (overrides) => AutoMovieArchetypeEnvironmentFurnishing.kitchenKit({ ...LAYOUT, overrides }),
        ["refrigerator", "counter-1", "range", "counter-2"],
      ],
      [
        "bedroom",
        (overrides) => AutoMovieArchetypeEnvironmentFurnishing.bedroomKit({ ...LAYOUT, overrides }),
        ["bed", "wardrobe", "chest"],
      ],
      [
        "living room",
        (overrides) => AutoMovieArchetypeEnvironmentFurnishing.livingRoomKit({ ...LAYOUT, overrides }),
        ["sofa", "coffee", "armchair-left", "armchair-right", "bookcase"],
      ],
    ];
    for (const [name, kit, expected] of kits) {
      furnished(kit({ [expected[0]!]: at }));
      const refused = refusal(kit({ "no-such-piece": at }));
      assert.equal(refused.axis, "overrides.no-such-piece", name);
      assert.deepEqual(
        refused.feasible,
        { kind: "alternatives", values: expected },
        name,
      );
    }
  });
});
