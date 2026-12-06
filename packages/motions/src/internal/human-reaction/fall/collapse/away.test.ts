import type { IAutoMovieMotionHumanCollapse, IAutoMovieMotionTarget, IAutoMovieVector3 } from "@automovie/interface";

import { motionActionContext } from "../../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStandPosture } from "../../../locomotion/prepareStandPosture";
import { away } from "./away";

const body = motionHumanBody("m-average");
const stand = prepareStandPosture(body);

function side(yaw: number, at?: IAutoMovieVector3) {
  const target: IAutoMovieMotionTarget | undefined =
    at === undefined ? undefined : ({ kind: "point", frame: "world", at } as IAutoMovieMotionTarget);
  const params = { ...(target === undefined ? {} : { target }) } as IAutoMovieMotionHumanCollapse.IParams;
  return away(motionActionContext(body, params, { posture: stand({ x: 0, y: 0, z: 0 }, yaw) }));
}

test("falls to the left with no blow or a blow from straight ahead", () => {
  assert.equal(side(0), "left");
  assert.equal(side(0, { x: 0, y: 1.2, z: 1 }), "left");
});

test("falls away from the blow: mirroring the blow across the body flips the side", () => {
  const one = side(0, { x: 1, y: 1.2, z: 0.3 });
  const other = side(0, { x: -1, y: 1.2, z: 0.3 });
  assert.notEqual(one, other);
});

test("reads the blow in the body's frame: a half turn flips the side of a fixed blow", () => {
  const blow = { x: 1, y: 1.2, z: 0.2 };
  assert.notEqual(side(0, blow), side(180, blow));
  assert.equal(side(90, { x: 0, y: 1.2, z: -1 }), side(0, { x: 1, y: 1.2, z: 0 }));
});
