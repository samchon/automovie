import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentPiece,
  IAutoMovieFurnishingLayout,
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
      if (name !== "living") continue;
      const [left, right] = ["left", "right"].map(
        (side) => placed.value.anchors[`room/armchair-${side}`]!.translation,
      );
      assert.ok(left!.x < 0, "the left armchair stands toward -X");
      assert.ok(nclose(left!.x + right!.x, 0, 1e-9), "they stand about the table");
    }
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
    const refused = refusal(cafe({ "table-3/table": { at: { x: 0, z: 0 } } }));
    assert.equal(refused.axis, "overrides.table-3/table");
    assert.deepEqual(refused.feasible, {
      kind: "alternatives",
      values: [
        "counter",
        "table-1/table",
        "table-1/chair-near",
        "table-1/chair-far",
        "table-2/table",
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
