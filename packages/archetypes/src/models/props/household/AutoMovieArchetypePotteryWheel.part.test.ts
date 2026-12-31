import assert from "node:assert/strict";
import { test } from "vitest";

import { POTTERY_WHEEL_SIZE } from "../../../internal/handheld-accessories/POTTERY_WHEEL_SIZE";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePotteryWheel } from "./AutoMovieArchetypePotteryWheel";

const ref = POTTERY_WHEEL_SIZE;

test("stands the pottery wheel at its reference size and mass and spins its head", () => {
  const part = AutoMovieArchetypePotteryWheel.part();
  assertObjectPart(part, {
    kg: ref.mass,
    size: [ref.head, ref.height + ref.start, ref.head],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["inside", "mark", "outside"]);
  assert.deepEqual(Object.keys(part.controls!).sort(), ["head", "raise"]);
});

test("carries the mark and clay wall around the turning head", () =>
  readObjects({ wheel: AutoMovieArchetypePotteryWheel.part() }, ({ site }) => {
    assertTriple(site("wheel", "mark").at, [0, ref.height, ref.mark], "mark at rest");
    assertTriple(site("wheel", "mark", { head: 90 }).at, [ref.mark, ref.height, 0], "mark turned");
    assertTriple(site("wheel", "outside").at, [0, ref.height + ref.start, ref.clay], "outer rim");
    assertTriple(
      site("wheel", "inside").at,
      [0, ref.height + ref.start, ref.clay - ref.wall],
      "inner rim",
    );
  }));
