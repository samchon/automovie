import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanPartnerClearOnto } from "../../internal/partner-contact/prepareHumanPartnerClearOnto";

test(
  "appends partner obstacles and leaves a posture with no owned goal unchanged",
  () => {
    function segment(
      bone: "head" | "chest" | "hips",
    ): IAutoMovieMotionHumanColliders.IPlaced {
      return {
        bone,
        pose: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        shapes: [],
      };
    }

    const POSTURE: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {
        leftArm: {
          point: { x: 0.3, y: 1.2, z: 0.3 },
          bend: { x: 0.4, y: 1.1, z: 0 },
          clear: [segment("hips")],
        },
      },
    };

    const cleared: IAutoMovieMotionHumanPosture =
      prepareHumanPartnerClearOnto("leftArm")(POSTURE, [
        segment("head"),
        segment("chest"),
      ]);
    assert.ok(
      cleared.limbs
        .leftArm!.clear!.map(
          (s: IAutoMovieMotionHumanColliders.IPlaced): string => s.bone,
        )
        .join() === "hips,head,chest" &&
      cleared.limbs.leftArm!.rests === undefined &&
      POSTURE.limbs.leftArm!.clear!.length === 1,
      "the partner's segments after the goal's own",
    );

    const rested: IAutoMovieMotionHumanPosture =
      prepareHumanPartnerClearOnto("leftArm")(POSTURE, [], [segment("chest")]);
    assert.ok(
      rested.limbs.leftArm!.rests?.length === 1 &&
      rested.limbs.leftArm!.rests[0]!.bone === "chest",
      "a rest segment",
    );

    assert.ok(
      prepareHumanPartnerClearOnto("rightArm")(POSTURE, [
        segment("head"),
      ]) === POSTURE,
      "no goal, unchanged",
    );
  },
);
