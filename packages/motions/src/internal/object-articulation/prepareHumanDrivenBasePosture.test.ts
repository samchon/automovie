import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedRoot,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";

import { prepareHumanDrivenBasePosture } from "./prepareHumanDrivenBasePosture";

describe("prepareHumanDrivenBasePosture", () => {
  test("lays independent root and root-bearing posture tracks over entry and returns undefined for overlays, input-coupled roots, or live followers", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const rootTrack: IAutoMovieMotionHumanPreparedRoot = {
      type: "root",
      start: 0,
      end: 2.0,
      position: {
        times: [0, 2.0],
        width: 3,
        degree: 1,
        coefficients: [0, 0.5, context.entry.posture.root.y, 0, 0, 1.0],
      },
      rotation: {
        times: [0, 2.0],
        width: 4,
        degree: 0,
        coefficients: [0, 0, 0],
        origins: [0, 0, 0, 1],
      },
    };
    const baseMotion = {
      ...preparedMotion.part({ tracks: [rootTrack] }),
      end: 2.0,
      interrupts: {},
    };

    const read = prepareHumanDrivenBasePosture({ context, motion: baseMotion })!;
    assert.ok(
      vclose(
        read(1.0).root,
        { x: 0.5, y: context.entry.posture.root.y, z: 1.0 },
        1e-9,
      ),
    );

    const postureTrack: IAutoMovieMotionHumanPreparedPosture = {
      type: "posture",
      name: "turnBase",
      slot: 0,
      over: false,
      start: 0,
      end: 2.0,
      channels: ["root", "trunk", "leftLeg", "rightLeg"],
      driven: ["root", "trunk", "leftLeg", "rightLeg"],
      read: (t: number) => ({
        ...context.entry.posture,
        root: { x: 0, y: context.entry.posture.root.y, z: 0 },
        yaw: 45 * t,
      }),
    };
    const readPosture = prepareHumanDrivenBasePosture({
      context,
      motion: { ...baseMotion, tracks: [postureTrack] },
    })!;
    assert.ok(readPosture !== undefined);
    assert.equal(readPosture(1.0).yaw, 45);

    assert.equal(
      prepareHumanDrivenBasePosture({
        context,
        motion: { ...baseMotion, overlay: true },
      }),
      undefined,
    );
    assert.equal(
      prepareHumanDrivenBasePosture({
        context,
        motion: {
          ...baseMotion,
          tracks: [{ ...rootTrack, source: 0 }],
        },
      }),
      undefined,
    );
  });
});
