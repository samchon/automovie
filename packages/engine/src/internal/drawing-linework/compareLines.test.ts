import type { IAutoMovieDrawingLine } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { compareLines } from "./compareLines";

const line = (overrides: Partial<IAutoMovieDrawingLine>): IAutoMovieDrawingLine =>
  ({
    role: "projected",
    layer: "wall",
    owner: "w1",
    from: { x: 0, y: 0 },
    to: { x: 1, y: 0 },
    ...overrides,
  }) as IAutoMovieDrawingLine;

void test("orders by role rank, then layer, owner, start and end", (): void => {
  assert.equal(compareLines(line({}), line({})), 0);
  assert.ok(compareLines(line({ role: "cut" }), line({ role: "hidden" })) < 0);
  assert.ok(compareLines(line({ role: "hidden", layer: "a" }), line({ role: "overhead", layer: "z" })) > 0);
  assert.ok(compareLines(line({ layer: "B" }), line({ layer: "a" })) < 0);
  assert.ok(compareLines(line({ owner: "w2" }), line({ owner: "w1" })) > 0);
  assert.ok(compareLines(line({ from: { x: -1, y: 0 } }), line({})) < 0);
  assert.ok(compareLines(line({ to: { x: 2, y: 0 } }), line({})) > 0);
});
