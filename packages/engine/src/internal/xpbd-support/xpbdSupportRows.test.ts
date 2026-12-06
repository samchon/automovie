import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";
import { readXpbdSupportImpulse } from "./readXpbdSupportImpulse";
import { readXpbdSupportTwistCapacity } from "./readXpbdSupportTwistCapacity";
import { readXpbdSupportVelocity } from "./readXpbdSupportVelocity";
import { selectIndependentXpbdSupportRows } from "./selectIndependentXpbdSupportRows";

describe("XPBD support row", () => {
  it("reads a spatial response through a linear row and a moment row", () => {
    const point: IAutoMovieVector3 = vector(0, 2, 0);
    const direction: IAutoMovieVector3 = vector(1, 0, 0);
    const row = { state: 0, point, direction };
    const turn = { ...row, moment: true, direction: vector(0, 0, 1) };
    const response = { change: [[0, 0, 2, 3, 0, 0]], rates: [] };
    assert.deepEqual(readXpbdSupportImpulse(row), [0, 0, -2, 1, 0, 0]);
    assert.deepEqual(readXpbdSupportImpulse(turn), [0, 0, 1, 0, 0, 0]);
    assert.equal(readXpbdSupportVelocity(row, response), -1);
    assert.equal(readXpbdSupportVelocity(turn, response), 2);
  });

  it("weights each loaded lever and ignores unloaded and negative rows", () => {
    assert.equal(
      readXpbdSupportTwistCapacity(
        [vector(1, 0, 2), vector(2, 0, 0), vector(50, 0, 0), vector(60, 0, 0)],
        [vector(1, 0, 0), vector(0, 0, 1)],
        [2, 3, 0, -4],
      ),
      12,
    );
  });
});

describe("selectIndependentXpbdSupportRows", () => {
  it("keeps only three independent normals of a four-corner sole", () => {
    const set: AutoMovieEngineXpbdSupportRows.ISet = {
      rows: [vector(-1, 0, -1), vector(1, 0, -1), vector(-1, 0, 1), vector(1, 0, 1)].map(
        (point: IAutoMovieVector3): AutoMovieEngineXpbdSupportRows.IRow => ({
          state: 0,
          point,
          direction: vector(0, 1, 0),
          velocity: 0,
          lower: 0,
        }),
      ),
      patches: [
        {
          friction: 0,
          normal: 0,
          prior: { first: 0, second: 0 },
          normals: [0, 1, 2, 3],
          tangents: [],
        },
      ],
    };

    // Normal impulse at a floor point spans vertical force and two moments.
    assert.deepEqual(selectIndependentXpbdSupportRows(set), [0, 1, 2]);
  });
});

function vector(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
