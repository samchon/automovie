import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkHipTwist } from "./walkHipTwist";

type Rom = typeof AutoMovieEngineDefaultHumanoidRom;

/** The default table with each hip's twist replaced. */
function rom(left: [number, number] | null, right: [number, number]): Rom {
  return {
    ...AutoMovieEngineDefaultHumanoidRom,
    leftUpperLeg: {
      ...AutoMovieEngineDefaultHumanoidRom.leftUpperLeg!,
      twist: left === null ? null : { min: left[0], max: left[1] },
    },
    rightUpperLeg: {
      ...AutoMovieEngineDefaultHumanoidRom.rightUpperLeg!,
      twist: { min: right[0], max: right[1] },
    },
  } as Rom;
}

describe("walkHipTwist", () => {
  test("reads the lesser way of the stiffer hip", () => {
    // Left allows 40 in and 35 out, right 30 in and 45 out: 30 is the least.
    assert.equal(walkHipTwist(rom([-40, 35], [-30, 45])), 30);
    // An external limit can be the least too.
    assert.equal(walkHipTwist(rom([-40, 25], [-30, 45])), 25);
  });

  test("refuses a table that gives a hip no twist", () => {
    assert.throws(() => walkHipTwist(rom(null, [-30, 45])), /leftUpperLeg no twist/);
  });
});
