import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_ANKLE_REACH } from "./HUMAN_ANKLE_REACH";
import { scaleHumanAnkle } from "./scaleHumanAnkle";

test("the end and band keep their order on a low ankle and on a tall one", (): void => {
  const { to, tip, band } = scaleHumanAnkle(20, 400);
  assert.ok(Math.abs(20 - (to - 2) * 400 - 4) < 1e-12);
  assert.ok(2 < band!.to && band!.to < tip! && tip! < band!.from && band!.from < to);
  assert.deepEqual(scaleHumanAnkle(100, 400), HUMAN_ANKLE_REACH);
});
