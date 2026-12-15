import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieCoreMath,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieRigidTransform,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import { prepareHumanKeyedSupportContact } from "./prepareHumanKeyedSupportContact";

test("a flat support on the floor clears the whole rigid part at its bearing point", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<"start" | "hold" | "end"> = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [{ name: "hold", length: 1, fixed: true }],
  }));
  const effectors: readonly IAutoMovieMotionHumanBase.ISupportEffector[] = [
    { type: "hand", side: "left", surface: "palm" },
    { type: "region", region: "sternum" },
  ];
  for (const effector of effectors) {
    const { frame }: IHumanKeyedSupportContact = requireMotionValue(prepareHumanKeyedSupportContact(context, phases, {
      effector, target: { type: "surface", under: { x: 0, y: 0, z: 0 } },
    }, 0));
    // Turn the named material normal down and place its point on y = 0.
    // Independently read the lowest point of each displayed shape there.
    const rotation: IAutoMovieQuaternion = AutoMovieCoreMath.rotationBetween(
      frame.normal, { x: 0, y: -1, z: 0 },
    );
    const low: number[] = [];
    for (const segment of body.colliders.segments) {
      if (segment.bone !== frame.bone) continue;
      const parent: IAutoMovieRigidTransform = {
        position: AutoMovieCoreQuaternion.rotateVector(
          rotation, AutoMovieCoreVector3.subtract(segment.offset, frame.point),
        ),
        rotation: AutoMovieCoreQuaternion.multiply(rotation, segment.rotation),
      };
      for (const shape of segment.shapes)
        low.push(AutoMovieCorePhysics.preparePhysicalShapeBoundsLowest(shape)(parent));
    }
    // Roundoff in the equivalent local and world frame constructions, metres.
    assert.ok(Math.abs(Math.min(...low)) <= 1e-12, `${frame.bone} floor height ${Math.min(...low)}`);
  }
});
