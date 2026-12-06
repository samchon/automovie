import type {
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineMotionFrame as Frame } from "../index";

const scope: IAutoMovieMotionEntityReader.IScope = {
  actor: "actor",
  reader: (): never => {
    throw new Error("World frames require no entity read.");
  },
};
const turn = {
  type: "turn",
  of: at(1, 0, 0),
  from: at(0, 0, 0),
  to: at(0, 1, 0),
  degrees: 90,
} as const;

describe("AutoMovieEngineMotionFrame.prepareTransform", () => {
  test("turns both position and attitude around the line between world targets", () => {
    const read = Frame.prepareTransform(scope, turn)(turn);
    const rotated = read(0);
    assert.ok(vclose(rotated.position, { x: 0, y: 0, z: -1 }, 1e-12));
    const sign = Math.sign(rotated.rotation.w);
    assert.ok(
      vclose(
        rotated.rotation,
        { x: 0, y: sign * Math.SQRT1_2, z: 0 },
        1e-12,
      ),
    );
    assert.ok(nclose(Math.abs(rotated.rotation.w), Math.SQRT1_2, 1e-12));
  });

  test("refuses a rotation axis through coincident targets", () => {
    const read = Frame.prepareTransform(scope, turn)({ ...turn, to: turn.from });
    assert.throws(() => read(0));
  });
});

function at(x: number, y: number, z: number): IAutoMovieMotionFrameTarget.IEntity {
  return {
    type: "world",
    transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}
