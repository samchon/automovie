import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { motionHumanBody } from "../../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStandPosture } from "../../../locomotion/prepareStandPosture";
import { prepareAtOrigin } from "./prepareAtOrigin";

const body = motionHumanBody("f-average");

test("measures a posture at root zero wherever its root stands", () => {
  const stand = prepareStandPosture(body);
  const frames = prepareAtOrigin(body);
  const here = frames(stand({ x: 0, y: 0, z: 0 }, 30));
  const there = frames(stand({ x: 4, y: 0.5, z: -7 }, 30));
  for (const bone of ["hips", "head", "leftFoot", "rightHand"] as const) {
    const a = here[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
    const b = there[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
    assert.ok(Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z) < 1e-12, bone);
  }
});

test("repeats one measure for repeated and interleaved postures", () => {
  const stand = prepareStandPosture(body);
  const frames = prepareAtOrigin(body, ["hips", "head"]);
  const a = stand({ x: 0, y: 0, z: 0 }, 0);
  const b = stand({ x: 0, y: 0, z: 0 }, 90);
  const first = frames(a)[AutoMovieEngineBoneIndex.head]!.worldPosition;
  frames(b);
  assert.deepEqual(frames(a)[AutoMovieEngineBoneIndex.head]!.worldPosition, first);
});
