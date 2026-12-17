import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBowViolinParams,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject } from "../../primitives/human/perform";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareHumanBowViolin } from "./prepareHumanBowViolin";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { testAffordance } from "../test/motions/testAffordance";

const PARAMS: IAutoMovieMotionHumanBowViolinParams = {
  bow: "bow",
  violin: "violin",
  string: "string1",
  direction: "down",
  duration: 0.8,
};

describe("prepareHumanBowViolin", () => {
  test("refuses an unheld bow, a two-handed bow hold, a non-positive stroke duration, or an undeclared violin", async () => {
    const body = await humanFixtureBody("m-average");

    assert.equal(readMotionFinding(prepareHumanBowViolin(motionActionContext(body, PARAMS))).axis, "bow");
    const shared: ReturnType<typeof prepareHumanBowViolin> = prepareHumanBowViolin(motionActionContext(body, PARAMS, {
      holds: { left: "bow", right: "bow" },
    }));
    assert.equal(readMotionFinding(shared).axis, "bow holders");
    const instant: ReturnType<typeof prepareHumanBowViolin> = prepareHumanBowViolin(motionActionContext(
      body,
      { ...PARAMS, duration: 0 },
      { holds: { right: "bow" } },
    ));
    assert.equal(readMotionFinding(instant).axis, "duration");
    const missing: ReturnType<typeof prepareHumanBowViolin> = prepareHumanBowViolin(
      motionActionContext(body, PARAMS, { holds: { right: "bow" } }),
    );
    assert.equal(missing.success, false);
    assert.equal(missing.value, null);
    assert.equal(readMotionFinding(missing).axis, "violin");
  });

  /**
   * A bow held in the right hand, its frog at the wrist, and a fixed violin
   * whose `string1` lies `offset` from the wrist.
   */
  async function stage(offset: IAutoMovieVector3): Promise<IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBowViolinParams>> {
    const body = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
    const posture: IAutoMovieMotionHumanPosture = {
      ...entry,
      joints: { ...entry.joints, rightUpperArm: [35, 22, 0], rightLowerArm: [75, 0, 0] },
    };
    const wrist: IAutoMovieResolvedBone = body.poseResolution
      .prepareBones(["rightHand"])
      .map(motionActionContext(body, {}, { posture }).entry.pose)[AutoMovieCoreBoneIndex.rightHand]!;
    const halfTurn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(180);
    const bow: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "bow",
      {
        affordances: [
          testAffordance("hairFrog", "surface", { x: 0, y: 0, z: 0 }),
          testAffordance("hairTip", "surface", { x: 0, y: 0, z: 0.24 }),
        ],
      },
      { position: wrist.worldPosition, rotation: halfTurn },
    );
    const violin: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "violin",
      {
        affordances: [
          testAffordance("string1", "bar", { x: 0, y: 0, z: -0.012 }, AutoMovieCoreQuaternion.identity(), { length: 0.3 }),
        ],
      },
      {
        position: AutoMovieCoreVector3.add(wrist.worldPosition, offset),
        rotation: AutoMovieCoreQuaternion.identity(),
        fixed: true,
      },
    );
    return motionActionContext(body, { ...PARAMS, duration: 0.625 }, {
      posture,
      holds: { right: bow.subject },
      carried: {
        right: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieCoreQuaternion.multiply(AutoMovieCoreQuaternion.inverse(wrist.worldRotation), halfTurn),
        },
      },
      props: [bow, violin],
    });
  }

  test("publishes the bow-violin family as an overlay over the reached stroke", async () => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      prepareHumanBowViolin(await stage({ x: 0.12, y: -0.025, z: 0.09 })),
    );
    assert.equal(plan.family, "bowViolin");
    assert.equal(plan.overlay, true);
    assert.equal(plan.decisive, "contact");
    assert.deepEqual(
      plan.inputs.find(({ name }) => name === "trace.right")?.target,
      { type: "site", entity: "violin", site: "string1" },
    );
  });

  test("stops at a refused reach without the family, the overlay or the stroke", async () => {
    const prepared: ReturnType<typeof prepareHumanBowViolin> = prepareHumanBowViolin(
      await stage({ x: 1.5, y: -0.025, z: 1.5 }),
    );
    assert.ok(!prepared.success);
    assert.ok(prepared.value !== null, "the entered base and held bow remain as the prefix");
    assert.equal(prepared.value.family, undefined);
    assert.equal(prepared.value.overlay, undefined);
    assert.ok(!prepared.value.inputs.some(({ name }) => name.startsWith("trace.")));
  });
});
