import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Reads a held prop's grip offset and contact window through custody commands.
 *
 * Scenarios:
 *
 * 1. A translated and turned glass retains its offset in the right grip.
 * 2. Carrying the glass maintains a right-hand grip over the whole action.
 * 3. Passing by a missing site refuses it and names the declared lip.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the custody offset, full grip window and typed missing-site refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls held, carry and regrip on one prepared entry with a fixed authored glass.
 * @evidence contracts/development/testing.md#independent-expectations Adding the authored 5 cm grip offset to the socket in the hand frame lets the public read recover that offset under the entry wrist transform.
 */
export async function test_motions_compose_human_held(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entered = motionActionContext(
    body,
    {},
    {
      at: { x: 1, y: 0, z: -2 },
      yaw: 40,
    },
  ).entry;
  const offset: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0.05 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      30,
    ),
  };
  const bones = body.poseResolution.prepareBones(["rightHand"]);
  const wrist: IAutoMovieQuaternion =
    bones.map(entered.pose)[AutoMovieEngineBoneIndex.rightHand]!.worldRotation;
  const socket: IAutoMovieMotionHumanHand.IFrame =
    AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip")(
      entered.pose,
    );
  const frame: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      socket.point,
      AutoMovieEngineQuaternion.rotateVector(wrist, offset.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(wrist, offset.rotation),
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: entered.posture,
      pose: entered.pose,
      holds: { right: "glass" },
      props: [
        {
          subject: "glass",
          frame,
          points: {},
          affordances: [
            {
              id: "lip",
              kind: "surface",
              frame: {
                translation: { x: 0, y: 0.2, z: 0 },
                rotation: AutoMovieEngineQuaternion.identity(),
                scale: { x: 1, y: 1, z: 1 },
              },
              extent: null,
            },
          ],
        },
      ],
    },
  );
  const held: IAutoMovieMotionHumanCustody.ICustody | null =
    AutoMovieMotionHumanCustody.held(context, { prop: "glass", time: 0 });
  TestValidator.predicate(
    "right grip keeps the glass offset at entry",
    held !== null &&
      held.subject === context.subject &&
      held.side === "right" &&
      held.start === 0 &&
      vclose(held.offset.position, offset.position, ROUNDING) &&
      qclose(held.offset.rotation, offset.rotation, ROUNDING),
  );

  const phases: IAutoMovieMotionHumanPhases =
    AutoMovieMotionHumanPhases.of(context, { approach: 1 });
  const carry: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanCustody.carry(context, {
      phases,
      prop: "glass",
      sides: ["right"],
      start: "start",
      end: "end",
    });
  TestValidator.equals("whole-action grip", carry.contacts, [
    {
      part: "rightHand",
      kind: "grip",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: "glass" },
    },
  ]);

  try {
    AutoMovieMotionHumanCustody.regrip(context, {
      phases,
      prop: "glass",
      side: "right",
      start: "approach",
      end: "contact",
      move: {
        type: "pass",
        site: { type: "site", entity: "glass", site: "spout" },
      },
    });
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    TestValidator.equals("refusal kind", error.kind, "affordance");
    TestValidator.equals("refusal axis", error.axis, "point");
    TestValidator.equals("refused point", error.value, "glass.spout");
    TestValidator.equals("available sites", error.feasible, {
      kind: "alternatives",
      values: ["lip"],
    });
    return;
  }
  TestValidator.predicate("a missing site is refused", false);
}

const ROUNDING: number = 1e-9;
