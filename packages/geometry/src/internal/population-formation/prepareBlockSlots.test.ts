import type { IAutoMoviePopulationBlock } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareBlockSlots } from "./prepareBlockSlots";

describe("prepareBlockSlots Q60", (): void => {
  test("dispatches first, last, empty-block, and overflow slots via cumulative prefix search", (): void => {
    const blocks: IAutoMoviePopulationBlock[] = [
      { count: 3, member: "a" } as unknown as IAutoMoviePopulationBlock,
      { count: 0, member: "empty" } as unknown as IAutoMoviePopulationBlock,
      { count: 2, member: "b" } as unknown as IAutoMoviePopulationBlock,
      { count: 4, member: "c" } as unknown as IAutoMoviePopulationBlock,
    ];
    const reader = prepareBlockSlots(blocks, (block) => {
      const label = (block as unknown as { readonly member: string }).member;
      return (within: number): string => `${label}:${within}`;
    });
    assert.equal(reader(0), "a:0");
    assert.equal(reader(2), "a:2");
    assert.equal(reader(3), "b:0");
    assert.equal(reader(4), "b:1");
    assert.equal(reader(5), "c:0");
    assert.equal(reader(8), "c:3");
    // Overflow beyond total count continues the last block.
    assert.equal(reader(10), "c:5");
  });
});
