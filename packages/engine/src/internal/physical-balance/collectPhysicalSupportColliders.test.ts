import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

import { PhysicalModelFixtures } from "../test/engine/PhysicalModelFixtures";
import { collectPhysicalSupportColliders } from "./collectPhysicalSupportColliders";

describe("collectPhysicalSupportColliders", () => {
  const segment: IAutoMoviePhysicalSegment = PhysicalModelFixtures.quadrupod().segments[0]!;

  test("lists the drawn shapes alone without contact shapes", () => {
    assert.deepEqual(collectPhysicalSupportColliders(segment), segment.shapes);
  });

  test("lists the contact shapes after the drawn shapes", () => {
    const sole = { ...segment.shapes[0]! };
    assert.deepEqual(
      collectPhysicalSupportColliders({ ...segment, contactShapes: [sole] }),
      [...segment.shapes, sole],
    );
  });
});
