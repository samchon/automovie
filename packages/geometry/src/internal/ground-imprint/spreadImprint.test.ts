import assert from "node:assert/strict";
import { nclose, ulps } from "@automovie/config";
import { describe, test } from "vitest";

import type { IImprintColumn } from "./IImprintColumn";
import { createImprintColumns } from "./createImprintColumns";
import { spreadImprint } from "./spreadImprint";

describe("spreadImprint", () => {
  test("raises the four columns beside a single one alike", () => {
    const columns = createImprintColumns((): number => 2, 1);
    const raised = spreadImprint(columns, new Map([[columns(0, 0), 1]]));
    assert.deepEqual([...raised].map(({ height, free }) => [height, free]), Array.from({ length: 4 }, () => [2.25, 2.25]));
  });

  test("moves all that an uneven print of any outline displaced to its outside", () => {
    const columns = createImprintColumns((): number => 0, 1);
    const pressed: Map<IImprintColumn, number> = new Map();
    let total: number = 0;
    for (let x: number = 0; x < 7; ++x)
      for (let z: number = 0; z < 5; ++z)
        if (x < 2 || z > 2) {
          const amount: number = 1 + ((3 * x + 7 * z) % 5);
          pressed.set(columns(x, z), amount);
          total += amount;
        }
    const raised = spreadImprint(columns, pressed);
    assert.ok([...raised].every((column: IImprintColumn): boolean => !pressed.has(column) && column.height > 0));
    const sum: number = [...raised].reduce((all: number, { height }): number => all + height, 0);
    assert.ok(nclose(sum, total, ulps(total, 200)));
  });
});
