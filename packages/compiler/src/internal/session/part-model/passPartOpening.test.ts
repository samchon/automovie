import { nclose } from "@automovie/config";
import type { IAutoMoviePartSpace } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SALOON, cubeModel, saloonModel, saloonRooms } from "../../test/saloonRooms";

const AT: readonly string[] = ["r1", ...SALOON];

/** Signed area of all rings: holes run with the clock and count below zero. */
function area(rings: readonly (readonly (readonly [number, number])[])[]): number {
  return rings.reduce(
    (sum, ring) =>
      ring.reduce((own, [x, y], i) => {
        const [nextX, nextY] = ring[(i + 1) % ring.length]!;
        return own + (x * nextY - nextX * y) / 2;
      }, sum),
    0,
  );
}

function crateAt(x: number): IAutoMoviePartSpace["places"] {
  return [
    {
      name: "crate",
      frame: { xyz: [x, 1, 2], xyzw: [0, 0, 0, 1] },
      use: { part: { type: "reference", target: "part-model", id: "crate" } },
    },
  ];
}

describe("parts.passage AC26", () => {
  test("follows the leaves of the named opening and what stands in the wall", () => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);
      const free = (places: IAutoMoviePartSpace["places"], state: Record<string, number>): number => {
        const passed = compiler.parts.passage(saloonRooms({ places }), AT, state);
        assert.ok(passed.success, JSON.stringify(passed.success ? null : passed.errors));
        return area(passed.value);
      };
      // An open leaf covers half its thickness, 20 mm, of the passage of 0.9 m by 1.2 m.
      for (const [state, width] of [
        [{}, 0],
        [{ left: 90 }, 0.43],
        [{ left: -90 }, 0.43],
        [{ left: 90, right: -90 }, 0.86],
      ] as const)
        assert.ok(nclose(free([], state), width * 1.2, 1e-9), JSON.stringify(state));
      const open = { left: 90, right: -90 };
      // The crate shows 0.2 m by 0.2 m where it stands in the wall and nothing where it stands in the room.
      assert.ok(nclose(free(crateAt(4), open), 0.86 * 1.2 - 0.04, 1e-9));
      assert.ok(nclose(free(crateAt(1), open), 0.86 * 1.2, 1e-9));
    } finally {
      compiler.close();
    }
  });

  test("tells of an unknown opening, control, model and installation", () => {
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.parts.replace([saloonModel()]).success);
      const told = (
        space: IAutoMoviePartSpace,
        path: readonly string[],
        state: Record<string, number> = {},
      ) => {
        const passed = compiler.parts.passage(space, path, state);
        assert.ok(!passed.success);
        assert.equal(passed.value, null);
        return passed.errors;
      };
      const [unknown] = told(saloonRooms(), ["r2", ...SALOON]);
      assert.equal(unknown!.kind, "reference");
      assert.deepEqual(unknown!.feasible, {
        kind: "alternatives",
        values: ["r0/wing/ground/saloon", "r1/wing/ground/saloon"],
      });
      assert.deepEqual(told(saloonRooms(), AT, { lid: 1 }).map(({ kind }) => kind), ["reference"]);
      assert.ok(
        told(saloonRooms({ mount: "none" }), AT).every(({ kind }) => kind === "reference"),
      );
      assert.ok(
        told(saloonRooms({ places: crateAt(1) }), AT).some(({ reason }) => reason.includes("crate")),
      );
    } finally {
      compiler.close();
    }
  });

  test("compiles the model of two openings once and keeps the space through other states", () => {
    const executed: string[] = [];
    const compiler: AutoMovieCompiler = new AutoMovieCompiler({
      observe: (event) => {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const count = (name: string): number => executed.filter((one) => one === name).length;
    try {
      assert.ok(compiler.parts.replace([saloonModel(), cubeModel("crate", 0.2)]).success);
      const pass = (places: IAutoMoviePartSpace["places"], left: number): unknown => {
        executed.length = 0;
        const passed = compiler.parts.passage(saloonRooms({ places }), AT, { left });
        assert.ok(passed.success);
        return passed.value;
      };
      pass(crateAt(1), 0);
      assert.equal(count("partModel.space"), 1);
      assert.equal(count("partModel.compile"), 2);
      pass(crateAt(1), 90);
      assert.equal(count("partModel.space"), 0);
      assert.equal(count("partModel.compile"), 0);
      // A moved crate lays the space out again and compiles no model.
      const moved = pass(crateAt(4), 90);
      assert.equal(count("partModel.space"), 1);
      assert.equal(count("partModel.compile"), 0);
      // An edit of the leaves reaches the passage, which then equals that of a new session.
      assert.ok(compiler.parts.update({ ...cubeModel("crate", 0.3) }).success);
      const larger = pass(crateAt(4), 90);
      assert.equal(count("partModel.compile"), 1);
      assert.notDeepEqual(larger, moved);
      const fresh: AutoMovieCompiler = new AutoMovieCompiler({ capacity: 0 });
      try {
        assert.ok(fresh.parts.replace([saloonModel(), cubeModel("crate", 0.3)]).success);
        const again = fresh.parts.passage(saloonRooms({ places: crateAt(4) }), AT, { left: 90 });
        assert.ok(again.success);
        assert.deepEqual(larger, again.value);
      } finally {
        fresh.close();
      }
    } finally {
      compiler.close();
    }
  });
});
