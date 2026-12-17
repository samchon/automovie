import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSurface,
} from "@automovie/interface";

import { readPreparedHumanPlan } from "../../action-preparation/readPreparedHumanPlan";
import { SIDES } from "../../reference-frames/SIDES";
import { prepareSurfaceBoardRide } from "../../surface-board/prepareSurfaceBoardRide";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { humanSurfaceBoardRide } from "./humanSurfaceBoardRide";

describe("humanSurfaceBoardRide", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("keeps the free arm let out and the gripping arm on its trajectory once the grip is prepared", (): void => {
    const standing: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const side: number = Math.sign(standing.entry.feet.left.ankle.x);
    const [flexion, abduction, twist]: readonly [number, number, number] =
      standing.entry.posture.joints.rightUpperArm ?? [0, 0, 0];
    // The free right arm enters 20° adducted into its thigh, which a hanging
    // arm is let out of. The left hand takes a rail beside its hip, where
    // letting that arm out would carry the hand off the rail.
    const entered: number = abduction - 20;
    const deck: IAutoMovieMotionHumanProp = {
      subject: "deck",
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      points: { rail: { point: { x: 0.255 * side, y: 0.9, z: 0 }, normal: { x: side, y: 0, z: 0 } } },
    };
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSurface.IBoardRideParams> =
      motionActionContext(body, { on: "deck", duration: 2, hands: { left: "rail" } }, {
        props: [deck],
        posture: {
          ...standing.entry.posture,
          joints: { ...standing.entry.posture.joints, rightUpperArm: [flexion, entered, twist] },
        },
        supports: SIDES.map((foot: (typeof SIDES)[number]): IAutoMovieMotionHumanActionContext["entry"]["supports"][number] => ({
          part: `${foot}Foot`, kind: "plant", support: { kind: "prop", subject: "deck" },
        })),
      });
    const board: IAutoMovieMotionHumanPropReader = context.prop("deck");
    const laid: IAutoMovieMotionHumanActionPlan = requireMotionValue(
      readPreparedHumanPlan(requireMotionValue(prepareSurfaceBoardRide(context, board, SIDES))),
    );
    const provisional: IAutoMovieMotionHumanActionPlan = requireMotionValue(humanSurfaceBoardRide(context, board));
    const ridden: IAutoMovieMotionHumanActionPlan = requireMotionValue(readPreparedHumanPlan(provisional));
    function upperArm(
      plan: IAutoMovieMotionHumanActionPlan,
      bone: "leftUpperArm" | "rightUpperArm",
      t: number,
    ): readonly [number, number, number] {
      const angles: IAutoMovieMotionHumanPosture["joints"][typeof bone] = plan.posture(t).joints[bone];
      assert.ok(angles !== undefined, `${bone} at ${t} s`);
      return angles;
    }
    for (const t of [0.5, 1, 2]) {
      const free: readonly [number, number, number] = upperArm(ridden, "rightUpperArm", t);
      const previewed: readonly [number, number, number] = upperArm(provisional, "rightUpperArm", t);
      const gripping: readonly [number, number, number] = upperArm(ridden, "leftUpperArm", t);
      const traced: readonly [number, number, number] = upperArm(laid, "leftUpperArm", t);
      assert.ok(free[1] > entered && !nclose(free[1], entered), `rightUpperArm let out at ${t} s`);
      for (const axis of [0, 1, 2] as const) {
        assert.ok(nclose(free[axis], previewed[axis]), `rightUpperArm[${axis}] at ${t} s`);
        assert.ok(nclose(gripping[axis], traced[axis]), `leftUpperArm[${axis}] at ${t} s`);
      }
    }
  });
});
