import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";
import { WALK_LEG_ANKLE } from "../locomotion/WALK_LEG_ANKLE";
import { prepareWalkLegLean } from "../locomotion/prepareWalkLegLean";
import { walkLegDorsal } from "../locomotion/walkLegDorsal";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { humanFootRoll } from "./humanFootRoll";
import { prepareHumanFootRelax } from "./prepareHumanFootRelax";
import { sideways } from "./sideways";

test("keeps the toe joint fixed and checks both final ankle angles under side load", async () => {
  const body = await humanFixtureBody("m-average");
  const rotation = AutoMovieCoreQuaternion.identity();
  const hips = prepareHipJoints(body);
  const lean = prepareWalkLegLean(body)(0);
  for (const side of ["left", "right"] as const) {
    const relax = prepareHumanFootRelax(body, side);
    const point = prepareHumanFootPoint(body, side, "mtp")();
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      pitch: 0,
      roll: 0,
      yaw: 0,
      limbs: {},
      joints: {},
    };
    const hip: IAutoMovieVector3 = hips(posture.root, rotation)[side];
    const straight = {
      rotation,
      ankle: { ...hip, y: hip.y - body.measure.thigh - body.measure.shank },
    };
    assert.equal(relax(posture, straight, 1), straight);
    const ask = {
      rotation,
      ankle: {
        x: hip.x + (side === "left" ? 0.32 : -0.32),
        y: hip.y - 0.55,
        z: hip.z - 0.12,
      },
    };
    const placed = relax(posture, ask, 1);
    assert.ok(AutoMovieCoreVector3.distance(point(ask), point(placed)) < 1e-12);
    const roll: number = humanFootRoll(placed.rotation);
    const vertical = AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(placed.rotation),
      { x: 0, y: 1, z: 0 },
    );
    const pitch: number = Math.atan2(vertical.z, vertical.y) * 180 / Math.PI;
    assert.ok(Math.abs(sideways(hip, placed.ankle, 0, roll)) <= 1e-6);
    assert.ok(lean(hip, placed.ankle) + pitch <= walkLegDorsal(1) - WALK_LEG_ANKLE + 1e-6);
  }
});
