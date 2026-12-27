import type { IAutoMovieCompilerQueryContext, IAutoMovieDressing } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareDressingFields } from "./prepareDressingFields";

test("each request observes a missing declaration or field once and only on demand", (): void => {
  let visits: number = 0;
  const reads: string[] = [];
  for (const present of [false, true, false]) {
    visits = 0;
    reads.length = 0;
    const input = prepareDressingFields(() => {
      ++visits;
      return present ? {
        id: "coat",
        field(key) { reads.push(String(key)); return undefined; },
        child() { assert.fail("No nested declaration is requested"); },
      } : undefined;
    });
    assert.equal(visits, 0);
    for (let i: number = 0; i < 4; ++i) assert.equal(input.wearerOfDressing(), undefined);
    assert.deepEqual(reads, present ? ["wearer"] : []);
    for (let i: number = 0; i < 2; ++i) {
      assert.equal(input.dressing()?.id, present ? "coat" : undefined);
      assert.equal(input.stanceOfDressing(), undefined);
      assert.equal(input.layersOfDressing(), undefined);
    }
    assert.deepEqual(reads, present ? ["wearer", "stance", "layers"] : []);
    assert.equal(visits, 1);
  }
});

test("a fresh request reads the selected wearer, stance and layers once", () => {
  for (const id of ["inner", "outer", "inner"]) {
    const members: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing> = {
      type: "dressing", id,
      wearer: { type: "surface", positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], joints: {} },
      stance: [{ coordinate: { of: id, axis: "abduction" }, value: 1 }],
      layers: [],
    };
    const reads: string[] = [];
    const input = prepareDressingFields(() => ({
      id,
      field(name) {
        reads.push(String(name));
        return { value: members[name as keyof typeof members] } as never;
      },
      child() { assert.fail("No nested declaration is requested"); },
    }));
    for (let k = 0; k < 3; ++k) {
      assert.equal(input.wearerOfDressing(), members.wearer);
      assert.equal(input.layersOfDressing(), members.layers);
      assert.equal(input.stanceOfDressing(), members.stance);
    }
    assert.deepEqual(reads, ["wearer", "layers", "stance"]);
  }
});
