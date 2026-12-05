import type { IAutoMovieHumanConicPose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicPoseMap } from "./humanConicPoseMap";

describe("humanConicPoseMap", () => {
  const path = (starts: number[], halves: number[], total: number): IAutoMovieHumanConicPose.IPath => ({
    lengths: [],
    angles: [],
    setbacks: [],
    starts,
    halves,
    total,
  });
  // Breakpoints 0, 8, 12, 20.
  const reference: IAutoMovieHumanConicPose.IPath = path([8], [2], 20);

  test("reads the identity as null when the breakpoints do not move", () => {
    assert.equal(humanConicPoseMap(reference, path([8], [2], 20)), null);
  });

  test("maps linearly between the breakpoints and with slope one outside them", () => {
    // Posed breakpoints 0, 7, 13, 21: the last run keeps its 8 mm back from the end.
    const map: ((station: number) => number) | null = humanConicPoseMap(reference, path([7], [3], 21));
    assert.ok(map !== null);
    assert.deepEqual([0, 4, 8, 10, 12, 16, 20].map(map), [0, 3.5, 7, 10, 13, 17, 21]);
    assert.deepEqual([map(-2), map(25)], [-2, 26]);
  });

  test("ends a turn's span where the next run, of its reference length, starts", () => {
    // Two turns: reference breakpoints 0, 5, 7, 15, 19, 30; posed 0, 4, 7, 14, 20, 32.
    const map: ((station: number) => number) | null = humanConicPoseMap(path([5, 15], [1, 2], 30), path([4, 14], [1.5, 3], 32));
    assert.ok(map !== null);
    // The second run (7 to 15, 8 mm) ends at the posed turn's start 14, so starts at 6: the first span runs from 4 to 6.
    assert.deepEqual([5, 7, 15, 19, 30].map(map), [4, 6, 14, 21, 32]);
  });

  test("steps over a straight joint's empty span, reading its station by the run before it", () => {
    // Reference breakpoints 0, 8, 8, 16; posed 0, 9, 10, 18. A station equal to an earlier breakpoint returns on
    // that breakpoint's segment, so no step ever divides by an empty span.
    const map: ((station: number) => number) | null = humanConicPoseMap(path([8], [0], 16), path([9], [0], 18));
    assert.ok(map !== null);
    assert.deepEqual([4, 8, 8.5, 16].map(map), [4.5, 9, 10.5, 18]);
  });

  test("refuses a pose that leaves a turn's span without length", () => {
    assert.throws(() => humanConicPoseMap(reference, path([7], [0.5], 15)), /a turn's span is left without length/);
  });
});
