import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanWork,
  IAutoMovieMotionMeeting,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanClearance,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A declined offer leaves and regains the displayed hand pose.
 *
 * Scenarios:
 *
 * 1. The offer starts from a resting hand or interrupts a prepared movement
 *    toward palms together. The wrist and ring finger start and finish at
 *    their displayed entry positions, and the other wrist stays there.
 * 2. The offered palm reaches the fixed site at the shared film cue. The
 *    ring finger stays outside the thigh up to the film skin allowance
 *    on the approach and the return. Both roles keep their entry support.
 * 3. The refusal holds its hand in place. Both roles publish only the
 *    given arrival and departure cues and neither publishes a grip.
 * 4. An offer fits its hand once. Reading its return, approach and hold again
 *    uses the same prepared motion.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the entry, physical gap, supports and shared clock.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Exchange.handshake directly with prepared entry poses and a typed meeting, then evaluates only its action-local tracks.
 * @evidence contracts/development/testing.md#independent-expectations The entered and offered material points come from skeletal placement, the clocks come from the supplied meeting, and the gap comes from the displayed collider pair under the existing self-contact tolerance.
 */
export async function test_motions_handling_handshake_offer_entry(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const standBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    standing.entry.pose,
  );
  const shoulder: IAutoMovieVector3 = position(standBones, "rightUpperArm");
  const chest: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    shoulder,
    position(standBones, "leftUpperArm"),
  )(0.5);
  const phases: IAutoMovieMotionHumanPhases<"approach" | "touch" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(standing, {
      phases: [
        { name: "approach", length: 0.5, fixed: true, event: false },
        { name: "touch", length: 0.5, fixed: true },
      ],
    });
  const palms: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    standing,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(standing, { phases }),
      parts: [
        AutoMovieMotionHumanReach.meet(standing, {
          phases,
          site: {
            type: "world",
            transform: {
              position: {
                x: chest.x,
                y: chest.y - 0.16,
                z: chest.z + 0.39,
              },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          contact: "palms",
          times: { contact: "touch" },
        }),
      ],
    },
  );
  const entering: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanEvaluator
    .prepareRead(body, palms)(phases.time("touch") / 2, [], undefined, standing.entry.posture);
  const site: IAutoMovieVector3 = {
    x: chest.x,
    y: shoulder.y - body.measure.upperArm,
    z: shoulder.z + body.measure.forearm,
  };
  const offset: number = 3;
  const approach: number = 0.65;
  const hold: number = 0.8;
  const meeting: IAutoMovieMotionMeeting = {
    kind: "handshake",
    frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
    contacts: { initiator: site, responder: site },
    normals: {
      initiator: { x: 1, y: 0, z: 0 },
      responder: { x: -1, y: 0, z: 0 },
    },
    instants: {
      ready: offset + approach,
      stroke: offset + approach,
      relax: offset + approach + hold,
    },
    roles: [
      { name: "initiator", subject: "offerer" },
      { name: "responder", subject: "refuser" },
    ],
    solid: true,
  };
  for (const posture of [standing.entry.posture, entering]) {
    let fits: number = 0;
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandshakeParams> = {
      ...motionActionContext<AutoMovieMotionHumanExchange.IHandshakeParams>(
        body,
        { partner: "refuser", outcome: "offer" },
        {
          subject: "offerer",
          offset,
          posture,
          pose: posture === entering ? display(entering) : standing.entry.pose,
          meeting: () => meeting,
        },
      ),
      work: (item: IAutoMovieMotionHumanWork): void => {
        if (item.kind === "fit" && item.operation === "fitHumanLimb") ++fits;
      },
    };
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanExchange.handshake(
      context,
    );
    TestValidator.equals("one fit of the offered hand", fits, 1);
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const clearance: ReturnType<typeof AutoMovieMotionHumanClearance.prepareQuery> =
      AutoMovieMotionHumanClearance.prepareQuery(context, {
        parts: ["rightRingDistal"],
        subjects: [{ type: "own", bones: ["rightUpperLeg"] }],
      });
    const initial: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      context.entry.pose,
    );
    const [ready, relax] = motion.events.map(({ time }) => time);
    const seconds: readonly number[] = [
      0,
      approach / 8,
      approach / 4,
      (3 * approach) / 8,
      approach / 2,
      (5 * approach) / 8,
      (3 * approach) / 4,
      (7 * approach) / 8,
      ready!,
      relax!,
      relax! + approach / 8,
      relax! + approach / 4,
      relax! + (3 * approach) / 8,
      relax! + approach / 2,
      relax! + (5 * approach) / 8,
      relax! + (3 * approach) / 4,
      relax! + (7 * approach) / 8,
      motion.end * (1 - Number.EPSILON),
    ];
    for (const time of seconds) {
      const at: IAutoMovieMotionHumanPosture = read(
        time,
        [],
        undefined,
        posture,
      );
      const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
        display(at),
      );
      TestValidator.predicate(
        `the ring clears its own thigh at ${time} s`,
        clearance(at, time)[0]!.distance >= -AutoMovieEngineFilmTolerance.SELF,
      );
      TestValidator.predicate(
        `the passive wrist stays entered at ${time} s`,
        vclose(
          position(bones, "leftHand"),
          position(initial, "leftHand"),
          POSITION_ERROR,
        ),
      );
      if (time === seconds[0] || time === seconds.at(-1))
        for (const bone of ["rightHand", "rightRingDistal"] as const)
          TestValidator.predicate(
            `${bone} recovers the entry at ${time} s`,
            vclose(position(bones, bone), position(initial, bone), POSITION_ERROR),
          );
      if (time === ready || time === relax) {
        const wrist = bones[AutoMovieEngineBoneIndex.rightHand]!;
        const palm: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint({
          position: wrist.worldPosition,
          rotation: wrist.worldRotation,
        })(body.surfaces.sockets.palmRight.point);
        TestValidator.predicate(
          "the displayed palm meets the offer site",
          AutoMovieEngineVector3.distance(palm, site) <= AutoMovieEngineFilmTolerance.SITE,
        );
      }
    }
    for (const time of [relax! + approach / 2, approach / 2, ready!, relax!])
      read(time, [], undefined, posture);
    TestValidator.equals("the same fit serves shuffled playback", fits, 1);
    checkRole(motion);
  }

  const other: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandshakeParams> =
    motionActionContext(
      body,
      { partner: "offerer", outcome: "refuse" },
      {
        subject: "refuser",
        offset,
        posture: standing.entry.posture,
        pose: standing.entry.pose,
        meeting: () => meeting,
      },
    );
  const refusal: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanExchange.handshake(
    other,
  );
  checkRole(refusal);
  const still: IAutoMovieMotionHumanPosture = AutoMovieMotionHumanEvaluator
    .prepareRead(body, refusal)(approach, [], undefined, other.entry.posture);
  TestValidator.predicate(
    "the refusal keeps the entered wrist",
    vclose(
      position(body.poseResolution.resolveMap(display(still)), "rightHand"),
      position(standBones, "rightHand"),
      POSITION_ERROR,
    ),
  );

  function checkRole(motion: IAutoMovieMotionHumanPrepared): void {
    TestValidator.equals(
      "the cues name only the declined offer",
      motion.events.map(({ name }) => name),
      ["ready", "relax"],
    );
    TestValidator.predicate(
      "the shared clock stays in film seconds",
      nclose(offset + motion.events[0]!.time, meeting.instants.stroke, 1e-9) &&
        nclose(offset + motion.events[1]!.time, meeting.instants.relax, 1e-9) &&
        nclose(motion.end, 2 * approach + hold, 1e-9),
    );
    TestValidator.equals(
      "both feet stay planted and neither role grips",
      motion.contacts.map(({ part, kind, support }) => [
        part,
        kind,
        support.kind,
      ]),
      [
        ["leftFoot", "plant", "ground"],
        ["rightFoot", "plant", "ground"],
      ],
    );
    TestValidator.equals(
      "there is no decisive grip",
      motion.decisive,
      undefined,
    );
  }
}

/** Read a displayed joint centre in world metres. */
function position(bones: IAutoMovieResolvedBones, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
  return bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
}

/** Coincident joint centres are compared within one tenth of a millimetre. */
const POSITION_ERROR: number = 0.0001;
