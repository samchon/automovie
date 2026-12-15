import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCollapse,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionActionContext } from "../../../test/motions/motionActionContext";
import { AutoMovieMotionHumanBody } from "../../../../primitives/human/body/AutoMovieMotionHumanBody";
import { humanFixture } from "../../../test/human/fixtures/humanFixture";
import { requireMotionValue } from "../../../test/motions/requireMotionValue";
import { prepareStandPosture } from "../../../locomotion/prepareStandPosture";
import { away } from "./away";

const rig: ReturnType<typeof humanFixture.rig> = humanFixture.rig("m-average");
const body: IAutoMovieMotionHumanBody =
  AutoMovieMotionHumanBody.create(rig.skeleton, rig.profile, rig.anthropometry);
const stand: ReturnType<typeof prepareStandPosture> = prepareStandPosture(body);

function side(yaw: number, at?: IAutoMovieVector3): AutoMovieHumanSide {
  const params: IAutoMovieMotionHumanCollapse.IParams =
    at === undefined ? {} : { target: { kind: "point", frame: "world", at } };
  return requireMotionValue(away(motionActionContext(body, params, {
    posture: stand({ x: 0, y: 0, z: 0 }, yaw),
  })));
}

test("falls to the left with no blow or a blow from straight ahead", (): void => {
  assert.equal(side(0), "left");
  assert.equal(side(0, { x: 0, y: 1.2, z: 1 }), "left");
});

test("falls away from a blow on either side", (): void => {
  // The performer's +X is left at zero yaw.
  assert.equal(side(0, { x: 1, y: 1.2, z: 0.3 }), "right");
  assert.equal(side(0, { x: -1, y: 1.2, z: 0.3 }), "left");
});

test("a half turn reverses the side of a fixed blow in the body's frame", (): void => {
  const blow: IAutoMovieVector3 = { x: 1, y: 1.2, z: 0.2 };
  assert.notEqual(side(0, blow), side(180, blow));
  assert.equal(side(90, { x: 0, y: 1.2, z: -1 }), side(0, { x: 1, y: 1.2, z: 0 }));
});
