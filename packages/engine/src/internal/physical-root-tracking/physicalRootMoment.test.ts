import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalRootTracking } from "../../physics/AutoMovieEnginePhysicalRootTracking";
import { physicalRootMoment } from "./physicalRootMoment";

describe("physicalRootMoment", () => {
  test("adds every swing hip's moment to the trunk's", () => {
    const input = {
      trunk: { x: 1, y: 0, z: 0 },
      swings: [
        { x: 0, y: 2, z: 0 },
        { x: 0.5, y: 0, z: -1 },
      ],
    } as unknown as AutoMovieEnginePhysicalRootTracking.IMomentInput;
    assert.deepEqual(physicalRootMoment(input), { x: 1.5, y: 2, z: -1 });
  });

  test("keeps the trunk moment with no swing hip", () => {
    const trunk = { x: 1, y: 2, z: 3 };
    const input = { trunk, swings: [] } as unknown as AutoMovieEnginePhysicalRootTracking.IMomentInput;
    assert.deepEqual(physicalRootMoment(input), trunk);
  });
});
