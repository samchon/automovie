import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanCustody } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Custody reads which hand holds a prop as the action enters and the prop's
 * frame in that hand's grip frame, and a prop's mass from its model.
 *
 * On an m-average performer standing at yaw 37 with a mug carried at a known
 * offset from the hand bone:
 *
 * 1. With the right hand holding the mug, `held` names the right hand, the acting
 *    performer, `start` 0, and the offset whose rotation is the carried
 *    rotation and whose position is the carried position less the grip socket's
 *    own place in the hand bone's frame.
 * 2. With the left hand holding it, the same holds for the left hand.
 * 3. With no hand holding it, `held` is null.
 * 4. `mass` reads the model's 0.35 kg; without a model it reads the fallback 1.2
 *    kg, and without either 0.09 kg.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name each hand, the empty hand and the three mass sources.
 * @evidence contracts/development/testing.md#behavioral-verification Reads custody through the owner on a context whose holds and carried offsets are stated.
 * @evidence contracts/development/testing.md#independent-expectations The offset is derived by hand: the grip socket is placed on the posed hand bone from the body's socket table, and the carried offset is re-expressed from the bone's origin to that socket.
 */
export async function test_motions_authoring_custody_held(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  for (const side of ["right", "left"] as const) {
    const carried: IAutoMovieRigidTransform = {
      position: { x: side === "right" ? 0.07 : -0.06, y: 0.03, z: -0.04 },
      rotation: turn(side === "right" ? 20 : -30),
    };
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        yaw: 37,
        offset: 2,
        props: [mug({ mass: 0.35 })],
        holds: { [side]: "mug" },
        carried: { [side]: carried },
      },
    );
    const custody: IAutoMovieMotionHumanCustody.ICustody | null =
      AutoMovieMotionHumanCustody.held(context, { prop: "mug", time: 0 });
    TestValidator.equals(`${side} holds`, custody?.side, side);
    TestValidator.equals(`${side} subject`, custody?.subject, "a");
    TestValidator.equals(`${side} start`, custody?.start, 0);
    const bone = side === "right" ? "rightHand" : "leftHand";
    const demand = body.poseResolution.prepareBones([bone]);
    const hand: IAutoMovieResolvedBone =
      demand.map(context.entry.pose)[AutoMovieEngineBoneIndex[bone]]!;
    const socket: IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        body.surfaces.sockets[side === "right" ? "gripRight" : "gripLeft"],
      )(hand);
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      carried.position,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(hand.worldRotation),
        AutoMovieEngineVector3.subtract(socket, hand.worldPosition),
      ),
    );
    TestValidator.predicate(
      `${side} offset position`,
      vclose(custody!.offset.position, expected, 1e-6),
    );
    TestValidator.predicate(
      `${side} offset rotation`,
      qclose(custody!.offset.rotation, carried.rotation, 1e-6),
    );
  }

  const empty: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [mug({ mass: 0.35 })] },
  );
  TestValidator.equals(
    "nobody holds",
    AutoMovieMotionHumanCustody.held(empty, { prop: "mug", time: 0 }),
    null,
  );
  TestValidator.predicate(
    "model mass",
    nclose(AutoMovieMotionHumanCustody.mass(empty, { prop: "mug" }), 0.35),
  );
  const bare: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [mug({})] },
  );
  TestValidator.predicate(
    "fallback mass",
    nclose(
      AutoMovieMotionHumanCustody.mass(bare, { prop: "mug", fallback: 1.2 }),
      1.2,
    ),
  );
  TestValidator.predicate(
    "default mass",
    nclose(AutoMovieMotionHumanCustody.mass(bare, { prop: "mug" }), 0.09),
  );
}

/*
 * A mug standing at the origin, with a model mass when given.
 */
function mug(props: IMug): IAutoMovieMotionHumanProp {
  return {
    subject: "mug",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineQuaternion.identity(),
    },
    points: {},
    shapes: [],
    affordances: [],
    ...(props.mass === undefined
      ? {}
      : { body: { mass: props.mass, centerOfMass: null } }),
  };
}

/*
 * What the mug fixture varies.
 */
interface IMug {
  /** The model's mass, kilograms; none when absent. */
  mass?: number;
}
