import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { humanPursuitSearch } from "./humanPursuitSearch";

/** A chain that records the walks and stands it is given. */
class Recorder {
  public constructor(public readonly steps: readonly string[] = []) {}

  public walk(params: { to: IAutoMovieVector3 }): Recorder {
    return new Recorder([...this.steps, `walk ${params.to.x},${params.to.z}`]);
  }

  public stand(params: { hold: number }, anchor?: string): Recorder {
    return new Recorder([...this.steps, `stand ${params.hold} ${anchor ?? "-"}`]);
  }
}

describe("humanPursuitSearch", () => {
  test("walks to each place in turn and stands the default pause under its own anchor", () => {
    assert.deepEqual(
      humanPursuitSearch(new Recorder(), [
        { x: 1, y: 0, z: 2 },
        { x: -1, y: 0, z: 3 },
      ]).steps,
      ["walk 1,2", "stand 2 search0", "walk -1,3", "stand 2 search1"],
    );
  });

  test("anchors its stops by the name given and stands the pause given", () => {
    assert.deepEqual(humanPursuitSearch(new Recorder(), [{ x: 0, y: 0, z: 1 }], "look", 1).steps, [
      "walk 0,1",
      "stand 1 look0",
    ]);
  });

  test("returns the chain unchanged for no places", () => {
    const chain: Recorder = new Recorder();
    assert.equal(humanPursuitSearch(chain, []), chain);
  });
});
