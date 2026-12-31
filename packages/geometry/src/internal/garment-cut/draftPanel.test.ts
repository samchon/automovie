import type { IAutoMovieGarmentDart, IAutoMovieGarmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { draftPanel } from "./draftPanel";

/** A rectangle 2 m wide and 1 m tall. Its darts name their runs out of the order of the runs. */
const PIECE: IAutoMovieGarmentDeclaration.IPiece = {
  id: "front",
  grain: { x: 0, y: 1 },
  runs: [
    { id: "base", from: { x: 0, y: 0 }, allowance: 0 },
    { id: "right", from: { x: 2, y: 0 }, allowance: 0 },
    { id: "top", from: { x: 2, y: 1 }, allowance: 0 },
    { id: "left", from: { x: 0, y: 1 }, allowance: 0 },
  ],
  darts: [
    { run: "top", at: 0.5, intake: 0.25, depth: 0.5 },
    { run: "base", at: 1, intake: 0.5, depth: 0.5 },
    { run: "top", at: 1.5, intake: 0.5, depth: 0.25 },
  ],
};

test("each run takes its own darts in their stated order and gives up their intakes", (): void => {
  const drafted: ReturnType<typeof draftPanel> = draftPanel(PIECE);
  const chart: ReturnType<typeof drafted.draw> = drafted.draw(new Map());
  assert.deepEqual(
    chart.panel.darts!.map(({ edge, from, to }: IAutoMovieGarmentDart) => [edge, from, to]),
    [["base", 0.375, 0.625], ["top", 0.1875, 0.3125], ["top", 0.625, 0.875]],
  );
  assert.deepEqual([...chart.lengths], [["base", 1.5], ["right", 1], ["top", 1.25], ["left", 1]]);
  // A measure draws the wanted runs alone, and their darts still count against them.
  assert.deepEqual([...drafted.measure(new Map(), new Set(["top"]))], [["top", 1.25]]);
});

test("a dart of a run that the piece does not have is refused", (): void => {
  const drafted: ReturnType<typeof draftPanel> = draftPanel({
    ...PIECE,
    darts: [{ run: "hip", at: 0.5, intake: 0.25, depth: 0.5 }],
  });
  assert.throws(() => drafted.draw(new Map()), /Missing dart run hip/);
});
