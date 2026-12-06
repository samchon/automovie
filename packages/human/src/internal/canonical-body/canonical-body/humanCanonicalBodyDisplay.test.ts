import type { IAutoMovieHumanBindBone, IAutoMovieHumanBonePlacement, IAutoMovieHumanCanonicalBody, IAutoMovieHumanSkeleton, IAutoMoviePose } from "@automovie/interface";

import { M_AVERAGE } from "../../../../../../test/src/support/people/M_AVERAGE";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanCanonicalBodyDisplay } from "./humanCanonicalBodyDisplay";
import { humanCanonicalBodyPrepare } from "./humanCanonicalBodyPrepare";
import { humanCanonicalBodyPrepareDisplay } from "./humanCanonicalBodyPrepareDisplay";

describe("humanCanonicalBodyDisplay", () => {
  type Display = Pick<IAutoMovieHumanSkeleton.IOutput, "bones" | "posed" | "compression">;
  const body: IAutoMovieHumanCanonicalBody.IBody = humanCanonicalBodyPrepare(M_AVERAGE.params, { id: "m-average", mass: M_AVERAGE.mass });
  const prepared: IAutoMovieHumanCanonicalBody.IDisplay = humanCanonicalBodyPrepareDisplay(body);
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.name,
    root: null,
    joints: [{ bone: "leftUpperArm", flexion: 30, abduction: 20, twist: null }],
  };

  test("reads the rest bones at their centres with identity rotations when no pose is given", () => {
    const display: Display = humanCanonicalBodyDisplay(body);
    assert.deepEqual(display.bones, prepared.bones);
    assert.deepEqual(
      display.posed,
      prepared.bones.map((bone: IAutoMovieHumanBindBone): IAutoMovieHumanBonePlacement => ({ bone: bone.bone, position: bone.position, rotation: [0, 0, 0, 1] })),
    );
    assert.equal("compression" in display, false);
  });

  test("places a pose as the prepared display does", () => {
    const display: Display = humanCanonicalBodyDisplay(body, pose);
    assert.deepEqual(display.bones, prepared.bones);
    assert.deepEqual(display.posed, prepared.posed(pose));
    assert.equal("compression" in display, false);
  });

  test("passes a pose's chest compression through", () => {
    assert.equal(humanCanonicalBodyDisplay(body, { ...pose, compression: 0.04 }).compression, 0.04);
  });
});
