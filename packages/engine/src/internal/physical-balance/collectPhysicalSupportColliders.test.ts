import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

import { PhysicalModelFixtures } from "../../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
