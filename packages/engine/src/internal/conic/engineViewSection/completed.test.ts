import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieQuarters, IAutoMovieViewSection } from "@automovie/interface";

import { prepare } from "../engineViewSectionConic/prepare";
import { completed } from "./completed";

const E: number = Math.SQRT2 - 1;
const box: IAutoMovieViewSection.IBox = { extents: [3, 2, 3, 2] };
const shoulders: IAutoMovieQuarters<number> = [E, E, E, E];

test("adds the corner diagonals and keeps the measured girth", (): void => {
  const section = completed({ ...prepare(box, shoulders), girth: 12.5 });
  assert.equal(section.girth, 12.5);
  for (const value of section.diagonals) assert.ok(Math.abs(value - Math.sqrt(13 / 2)) < 1e-14);
});
