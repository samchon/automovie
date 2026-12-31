import assert from "node:assert/strict";
import { test } from "vitest";

import { fitPanels } from "./fitPanels";

test("a fitting draws a piece whole at its start and accepted steps, and only its runs in trials", () => {
  // Every draft reads the points. Only a whole draft reads the placement.
  let drafts = 0;
  let whole = 0;
  const piece = {
    id: "box",
    grain: { x: 0, y: 1 },
    get points() {
      ++drafts;
      return [];
    },
    get placement() {
      ++whole;
      return undefined;
    },
    runs: [
      { id: "base", from: { x: 0, y: 0 }, allowance: 0 },
      { id: "right", from: { x: { at: 0, plus: { span: 1 } }, y: 0 }, allowance: 0 },
      { id: "top", from: { x: { at: 0, plus: { span: 1 } }, y: 1 }, allowance: 0 },
      { id: "left", from: { x: 0, y: 1 }, allowance: 0 },
    ],
  };
  const values = new Map<string, number>();
  const fitted = fitPanels({
    unknowns: [{ id: "span", from: 0.2, below: 1 }],
    solve: [{ unknowns: ["span"], lengths: [{ runs: [{ piece: "box", run: "base" }], equals: 0.5 }] }],
    pieces: [piece],
  } as unknown as Parameters<typeof fitPanels>[0], values);
  assert.deepEqual([fitted.faults, fitted.undrawn], [[], []]);
  assert.ok(Math.abs(values.get("span")! - 0.5) < 1e-9);
  assert.ok(Math.abs(fitted.charts.get("box")!.lengths.get("base")! - 0.5) < 1e-9);
  assert.equal(fitted.charts.get("box")!.lengths.size, 4);
  // Each accepted step takes a difference and a trial before its one whole draft.
  assert.ok(whole >= 2);
  assert.ok(drafts - whole >= 2 * (whole - 1), `${whole} whole of ${drafts} drafts`);
});
