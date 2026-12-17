import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_BAND } from "../../body-fit/HUMAN_BODY_FIT_BAND";
import type { IHumanBodyFitExterior } from "../../body-fit/exterior/IHumanBodyFitExterior";
import { prepareHumanFitPairGap } from "../../body-fit/pairs/prepareHumanFitPairGap";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { prepareVaultClearance } from "./prepareVaultClearance";

describe("prepareVaultClearance", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const none: IHumanBodyFitExterior = { bones: [], read: () => [] };
  const { pairs } = prepareVaultClearance(body, none);
  const m = body.measure;

  test("keeps the thighs apart and each thigh from the other leg's shank", () => {
    const names: string[] = pairs.map(
      ({ a, b }) => `${a.bone}>${a.end}-${b.bone}>${b.end}`,
    );
    assert.deepEqual(names, [
      "leftUpperLeg>leftLowerLeg-rightUpperLeg>rightLowerLeg",
      "leftUpperLeg>leftLowerLeg-rightLowerLeg>rightFoot",
      "rightUpperLeg>rightLowerLeg-leftLowerLeg>leftFoot",
    ]);
    for (const { a, b } of pairs) {
      assert.ok(a.radius > 0 && a.radius <= m.thighRadius);
      const measured: number = b.bone.endsWith("UpperLeg")
        ? m.thighRadius
        : m.shankRadius;
      assert.ok(b.radius > 0 && b.radius <= measured);
    }
  });

  test("leaves a body standing as it enters unrefitted by its leg pairs", () => {
    const standing: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      motionActionContext(body, {}).entry.pose,
    );
    for (const pair of pairs)
      assert.ok(
        prepareHumanFitPairGap(pair)(standing).distance >= -HUMAN_BODY_FIT_BAND,
        `${pair.a.bone}-${pair.b.bone}`,
      );
  });
});
