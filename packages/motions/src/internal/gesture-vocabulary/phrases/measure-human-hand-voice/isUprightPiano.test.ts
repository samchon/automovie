import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

import { testAffordance } from "../../../../../../../test/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../../../test/src/support/unit";
import { isUprightPiano } from "./isUprightPiano";

const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

function reader(
  affordances: IAutoMovieMotionHumanPropReader["prop"]["affordances"],
): IAutoMovieMotionHumanPropReader {
  return {
    prop: {
      subject: "piano",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      points: {},
      affordances,
      shapes: [],
    },
    frame: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: ID }),
  };
}

describe("isUprightPiano", () => {
  test("returns true only when both a surface keybed and a damperPedal riding damperPedalHinge are declared", () => {
    const keybed = testAffordance("keybed", "surface", { x: 0, y: 0.72, z: 0 });
    const pedal = testAffordance("damperPedal", "surface", { x: 0, y: 0.06, z: 0 }, ID, {
      rides: "damperPedalHinge",
    });

    assert.equal(isUprightPiano(reader([keybed, pedal])), true);
    assert.equal(isUprightPiano(reader([keybed])), false);
    assert.equal(isUprightPiano(reader([pedal])), false);
    assert.equal(isUprightPiano(reader([{ ...keybed, kind: "handle" }, pedal])), false);
    assert.equal(isUprightPiano(reader([keybed, { ...pedal, rides: "other" }])), false);
    assert.equal(isUprightPiano(reader(undefined)), false);
  });
});
