import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSupportAim,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFixtureBody } from "../../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/features/internal/motionActionContext";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { plan } from "./plan";

/** An eye 1.6 m up aiming 10 m ahead along +z, the arms allowed 30 degrees. */
const AIM: IAutoMovieMotionHumanSupportAim.IAim = {
  pivot: { x: 0, y: 1.6, z: 0 },
  target: { x: 0, y: 1.6, z: 10 },
  arms: 30,
};

/** The average man entered on a cart from film second 0.5, counting the cart's reads. */
async function riding(
  motion: (seconds: number) => IAutoMovieRigidTransform,
): Promise<{ body: IAutoMovieMotionHumanBody; context: IAutoMovieMotionHumanActionContext<object>; reads: number[] }> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const reads: number[] = [];
  const context = motionActionContext(
    body,
    {},
    {
      offset: 0.5,
      supports: [{ part: "leftFoot", kind: "plant", support: { kind: "prop", subject: "cart" } }],
      props: [
        {
          subject: "cart",
          frame: motion(0),
          points: {},
          motion: (seconds: number): IAutoMovieRigidTransform => {
            reads.push(seconds);
            return motion(seconds);
          },
        },
      ],
    },
  );
  return { body, context, reads };
}

/** A one-second plan holding the entry's posture with a free right hand ahead of the chest. */
function held(context: IAutoMovieMotionHumanActionContext<object>): IAutoMovieMotionHumanActionPlan {
  const posture = {
    ...context.entry.posture,
    limbs: {
      ...context.entry.posture.limbs,
      rightArm: { point: { x: -0.2, y: 1.3, z: 0.4 }, bend: { x: -0.3, y: 1.1, z: 0.1 } },
    },
  };
  return { end: 1, events: [], contacts: [], posture: () => posture, still: { start: 0, end: 1 } };
}

/** A cart rolling along +X at 1 m/s. */
function rolling(seconds: number): IAutoMovieRigidTransform {
  return { position: { x: seconds, y: 0, z: 0 }, rotation: AutoMovieEngineQuaternion.identity() };
}

describe("plan", () => {
  test("keeps a plan entered on the ground as made", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const made: IAutoMovieMotionHumanActionPlan = held(context);
    const kept: IAutoMovieMotionHumanActionPlan = plan(context, made, ["rightArm"]);
    assert.equal(kept.posture, made.posture);
    assert.equal(kept.still, made.still);
    assert.deepEqual(kept.channels, ["rightArm"]);
  });

  test("carries the plan's goals with the cart but keeps its root and heading", async () => {
    const { context } = await riding(rolling);
    const made: IAutoMovieMotionHumanActionPlan = held(context);
    const carried: IAutoMovieMotionHumanActionPlan = plan(context, made, ["rightArm"]);
    assert.ok(!("still" in carried));
    const own = made.posture(0.5);
    const at = carried.posture(0.5);
    // The cart rolled 0.5 m between the act's start at 0.5 s and 1 s.
    assert.deepEqual(at.root, own.root);
    assert.equal(at.yaw, own.yaw);
    assert.ok(Math.abs(at.limbs.rightArm!.point.x - (own.limbs.rightArm!.point.x + 0.5)) <= 1e-9);
  });

  test("reads the cart once per aimed posture, at the asked film second", async () => {
    const { context, reads } = await riding(rolling);
    const aimed: IAutoMovieMotionHumanActionPlan = plan(context, held(context), ["rightArm"], AIM);
    reads.length = 0;
    // Repeated, reversed and interleaved seconds after preparation.
    const seconds: number[] = [0.75, 0.25, 0.75, 0];
    for (const t of seconds) aimed.posture(t);
    assert.deepEqual(reads, seconds.map((t) => t + 0.5));
  });

  test("refuses an aim a turning cart carries past the arms' bound", async () => {
    const spin = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const { context } = await riding((seconds: number) => ({
      position: { x: 0, y: 0, z: 0 },
      rotation: spin(150 * seconds),
    }));
    assert.throws(
      () => plan(context, held(context), ["rightArm"], AIM),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "target",
    );
  });
});
