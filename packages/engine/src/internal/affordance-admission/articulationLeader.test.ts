import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { articulationLeader } from "./articulationLeader";

const affordance = (id: string, kind: IAutoMovieAffordance["kind"], follows?: string): IAutoMovieAffordance => ({
  id,
  kind,
  frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  extent: null,
  ...(follows === undefined ? {} : { follows: { type: "ratio" as const, id: follows, ratio: 1 } }),
});

describe("articulationLeader", (): void => {
  test("returns the last link of a valid chain, or null", (): void => {
    const affordances = [affordance("wheel", "wheel", "crank"), affordance("crank", "crank"), affordance("loop", "knob", "loop")];
    assert.equal(articulationLeader(affordances, "wheel"), "crank");
    assert.equal(articulationLeader(affordances, "crank"), "crank");
    assert.equal(articulationLeader(affordances, "loop"), null);
  });
});
