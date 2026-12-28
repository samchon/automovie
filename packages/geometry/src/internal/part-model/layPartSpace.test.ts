import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { rotateVector } from "../rotation/quaternion/rotateVector";
import { saloonSpace } from "../test/part-model/saloonSpace";
import type { ILaidPartSpace } from "./ILaidPartSpace";
import { layPartSpace } from "./layPartSpace";

const FINISH = { color: "#ffffff" };
const CUT = [
  { x: -0.45, y: 0 },
  { x: 0.45, y: 0 },
  { x: 0.45, y: 2 },
  { x: -0.45, y: 2 },
];

function lay(options: Parameters<typeof saloonSpace>[1]): ILaidPartSpace {
  const { layout, openings } = saloonSpace("plan", options);
  return layPartSpace(layout as IAutoMovieEnvironmentDeclaration, openings!, new Map([[0, CUT]]));
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} against ${expected}`);
}

describe("layPartSpace", () => {
  it("reads an opening's frame through the lean of its wall and the place of its building", () => {
    const half: number = Math.SQRT1_2;
    const laid = lay({
      opening: { sill: 0.5 },
      level: { walls: [{ from: "hall", to: "bar", thickness: 0.3, lean: 10 }] },
      place: {
        on: ["plinth"],
        offset: { x: 10, y: 0, z: 0 },
        turn: { x: 0, y: half, z: 0, w: half },
      },
      entries: [
        {
          type: "place",
          id: "plinth",
          place: { offset: { x: 0, y: 1, z: 0 } },
          content: {
            type: "mass",
            height: 1,
            outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
            finish: FINISH,
          },
        },
      ],
    });
    assert.deepEqual(laid.faults, []);
    const { frame, wallThickness, endpoints } = laid.openings.get(0)!;
    // In the building the foot lies half a metre up the leaning face, over (4, 2) of the plan.
    // A quarter turn about +Y takes (x, z) to (z, -x), and the place adds (10, 1, 0).
    const lean: number = (10 * Math.PI) / 180;
    near(frame.translation.x, 12);
    near(frame.translation.y, 1 + 0.5 * Math.cos(lean));
    near(frame.translation.z, -(4 + 0.5 * Math.sin(lean)));
    const ahead = rotateVector(frame.rotation, { x: 0, y: 0, z: 1 });
    near(ahead.x, 0);
    near(ahead.y, -Math.sin(lean));
    near(ahead.z, -Math.cos(lean));
    assert.equal(wallThickness, 0.3);
    assert.deepEqual(endpoints, [
      ["wing", "ground", "hall"],
      ["wing", "ground", "bar"],
    ]);
  });

  it("puts the installed cut in place of the hole, and of a model that fills it", () => {
    const holeOf = ({ layout }: ILaidPartSpace) => {
      const [wing] = layout.entries;
      assert.ok(wing?.type === "place" && wing.content.type === "building");
      return wing.content.levels[0]!.openings![0]!;
    };
    const bare = lay({ opening: { fill: { type: "void", width: 3, height: 1 } } });
    assert.deepEqual(bare.faults, []);
    assert.deepEqual(holeOf(bare).outline, CUT);

    const filled = lay({
      opening: {
        fill: {
          type: "model",
          model: { type: "reference", target: "model", id: "door" },
          aperture: "way",
        },
      },
    });
    assert.deepEqual(
      filled.faults.map(({ kind, segments }) => [kind, segments]),
      [["conflict", ["openings", 0, "path"]]],
    );
    assert.deepEqual(holeOf(filled).fill, { type: "void", width: 0.9, height: 2 });
    assert.equal(filled.openings.size, 1);
  });

  it("tells of an opening, a room and a wall that the layout does not have", () => {
    const room = (id: string, x: number) =>
      ({ id, outline: { type: "rectangle", x, z: 0, width: 4, depth: 4 } }) as const;
    const kinds = (options: Parameters<typeof saloonSpace>[1]): readonly string[] => {
      const { faults, openings } = lay(options);
      assert.equal(openings.size, 0);
      return faults.map(({ kind }) => kind);
    };
    assert.deepEqual(kinds({ opening: { id: "gate" } }), ["reference"]);
    assert.deepEqual(kinds({ opening: { wall: { from: "hall", to: "cellar" } } }), [
      "reference",
    ]);
    assert.deepEqual(kinds({ level: { rooms: [room("hall", 0), room("bar", 8)] } }), [
      "conflict",
    ]);
  });

  it("lays out only the entries that an installed opening stands on", () => {
    let reads: number = 0;
    const annex: IAutoMovieEnvironmentBuilding = {
      type: "building",
      wallThickness: 0.2,
      slabThickness: 0.1,
      finish: FINISH,
      get levels() {
        ++reads;
        return [
          {
            id: "low",
            height: 3,
            rooms: [
              { id: "store", outline: { type: "rectangle", x: 0, z: 0, width: 2, depth: 2 } },
            ],
          },
        ] as const;
      },
    };
    const entries = [{ type: "place", id: "annex", content: annex }] as const;
    assert.equal(lay({ entries }).openings.size, 1);
    assert.equal(reads, 0);
    // The same building is laid out once the opening's own stands on it.
    assert.equal(lay({ entries, place: { on: ["annex"] } }).openings.size, 1);
    assert.ok(reads > 0);
  });

  it("skips environment layout when no cuts or no matching walls exist", () => {
    let choiceReads: number = 0;
    const { layout, openings } = saloonSpace("plan");
    const countedLayout: IAutoMovieEnvironmentDeclaration = {
      ...(layout as IAutoMovieEnvironmentDeclaration),
      get choices() {
        ++choiceReads;
        return {};
      },
    };
    const empty = layPartSpace(countedLayout, openings!, new Map());
    assert.equal(empty.layout, countedLayout);
    assert.equal(empty.openings.size, 0);
    assert.deepEqual(empty.faults, []);
    assert.equal(choiceReads, 0);

    // A cut whose opening does not exist reports its reference fault without calling environmentLayout.
    let seedReads: number = 0;
    const missing = saloonSpace("plan", { opening: { id: "gate" } });
    const watched: IAutoMovieEnvironmentDeclaration = {
      ...(missing.layout as IAutoMovieEnvironmentDeclaration),
      get seed() {
        ++seedReads;
        return missing.layout!.seed;
      },
    };
    const missed = layPartSpace(watched, missing.openings!, new Map([[0, CUT]]));
    assert.equal(missed.openings.size, 0);
    assert.deepEqual(missed.faults.map(({ kind }) => kind), ["reference"]);
    assert.equal(seedReads, 0);

    // Control: when an opening matches, environmentLayout runs and reads layout.seed once.
    const matched = saloonSpace("plan");
    let matchedSeedReads: number = 0;
    const watchedMatched: IAutoMovieEnvironmentDeclaration = {
      ...(matched.layout as IAutoMovieEnvironmentDeclaration),
      get seed() {
        ++matchedSeedReads;
        return matched.layout!.seed;
      },
    };
    const laid = layPartSpace(watchedMatched, matched.openings!, new Map([[0, CUT]]));
    assert.equal(laid.openings.size, 1);
    assert.ok(matchedSeedReads > 0);
  });
});
