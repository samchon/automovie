import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanPosture } from "../../posture/AutoMovieMotionHumanPosture";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { prepareReadHumanLegSwivel } from "./prepareReadHumanLegSwivel";

describe("prepareReadHumanLegSwivel", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("reads mirrored leg swivels within sagittal stance bounds on a symmetric crouch", () => {
    const stand = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
    const crouched = {
      ...stand,
      root: { ...stand.root, y: stand.root.y - 0.15 },
    };
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const bones = body.poseResolution.resolveMap(display(crouched));

    const left = prepareReadHumanLegSwivel(body, "left")(bones);
    const right = prepareReadHumanLegSwivel(body, "right")(bones);

    assert.equal(left.branch, right.branch);
    assert.ok(Math.abs(left.swivel) <= 90 && Math.abs(right.swivel) <= 90);
    assert.ok(nclose(left.swivel + right.swivel, 0, 1e-6));
  });
});
