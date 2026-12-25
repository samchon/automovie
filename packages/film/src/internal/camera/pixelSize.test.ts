import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pixelSize } from "./pixelSize";

test("a lens of 35 mm over a sensor of 24 mm draws 3.17 mm on one of 1080 lines at 5 m", (): void => {
  const near: number = 0.1;
  const top: number = (near * 12) / 35;
  assert.ok(nclose(pixelSize({ projection: { top, bottom: -top, near } }, 1080, 5), 0.0031746, 1e-7));
});
