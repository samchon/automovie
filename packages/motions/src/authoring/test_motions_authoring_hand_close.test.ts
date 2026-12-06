import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Close a hook grip at the contact second on the action clock.
 *
 * Scenarios:
 *
 * 1. A box that reaches the wrist at film contact retains the blocked
 *    index's 12 degree entry angle. The unobstructed hook reaches 45 degrees.
 * 2. The grip's events and defaults describe its closing and opening window.
 * 3. The digit blends from the entered base at 12 degrees and returns to it
 *    after release, passing through 28.5 degrees halfway along each ramp.
 * 4. A prop with no solid refuses on the target when preparing the part.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each configured angle, the two clocks, the track window and the refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls public close, prepare and the evaluator with an isolated entry posture and a moving prop.
 * @evidence contracts/development/testing.md#independent-expectations The box encloses the posed wrist and digits at the authored film second, so the index cannot begin curling. The index closes first in a hook and reaches its upper limit in the clear case. Each minimum-jerk ramp passes halfway between that limit and the entered base.
 */
export async function test_motions_authoring_hand_close(): Promise<void> {
  const entryFlexion: number = 12;
  const limit: number = 45;
  const halfway: number = (entryFlexion + limit) / 2;
  const body: IAutoMovieMotionHumanBody = AutoMovieMotionHumanBody.narrow(
    await humanFixtureBody("m-average"),
    {
      rightIndexProximal: {
        flexion: { minimum: 0, maximum: limit },
        abduction: { minimum: 0, maximum: 0 },
        twist: { minimum: 0, maximum: 0 },
      },
    },
  );
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { rightIndexProximal: [entryFlexion, 0, 0] },
    limbs: {},
  };
  const beneath: IAutoMovieMotionHumanPosture = {
    ...posture,
    joints: { rightIndexProximal: [0, 0, 0] },
  };
  const offset: number = 4;
  const contact: number = 0.6;
  const hold: number = 0.5;
  const releaseDuration: number = 0.4;
  const release: number = contact + hold;
  const actionEnd: number = release + releaseDuration;
  const filmContact: number = offset + contact;
  const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { offset, posture },
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    entry,
    { approach: contact, hold, release: releaseDuration },
  );
  const wrist: IAutoMovieVector3 =
    body.poseResolution.resolveMap(entry.entry.pose)[
      AutoMovieEngineBoneIndex.rightHand
    ]!.worldPosition;
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const far: IAutoMovieRigidTransform = {
    position: { x: 10, y: wrist.y, z: wrist.z },
    rotation: identity,
  };
  const box: IAutoMovieMotionHumanProp = {
    subject: "box",
    frame: far,
    points: {
      face: {
        point: { x: 0.25, y: 0, z: 0 },
        normal: { x: 1, y: 0, z: 0 },
      },
    },
    shapes: [
      {
        id: "solid",
        kind: "box",
        material: "wood",
        halfExtents: { x: 0.25, y: 0.25, z: 0.25 },
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      },
    ],
  };

  /** Bind the isolated action's prop and compose its prepared digit tracks. */
  function prepare(prop: IAutoMovieMotionHumanProp): IAutoMovieMotionHumanPrepared {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      { offset, posture, props: [prop] },
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanHand.close(context, {
          phases,
          side: "right",
          grip: "hook",
          target: { type: "site", entity: "box", site: "face" },
          start: "contact",
          end: "release",
        }),
      ],
    });
  }

  const blocked: IAutoMovieMotionHumanPrepared = prepare({
    ...box,
    motion: (t: number): IAutoMovieRigidTransform => ({
      rotation: identity,
      position: { ...wrist, x: wrist.x + 8 * (t - filmContact) },
    }),
  });
  const clear: IAutoMovieMotionHumanPrepared = prepare(box);
  const readBlocked: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, blocked);
  const readClear: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, clear);
  expectIndex(
    "box at film contact",
    readBlocked(contact, [], ["rightHand"], beneath),
    entryFlexion,
  );
  expectIndex(
    "unobstructed index reaches its limit",
    readClear(contact, [], ["rightHand"], beneath),
    limit,
  );

  const closure: number = 0.15;
  const opening: number = 0.2;
  const start: number = contact - closure;
  const end: number = release + opening;
  TestValidator.predicate(
    "index track closes and opens over the configured window",
    clear.tracks.some(
      (track) =>
        track.type === "joint" &&
        track.bone === "rightIndexProximal" &&
        nclose(track.start, start, 1e-9) &&
        nclose(track.end, end, 1e-9),
    ),
  );
  TestValidator.equals(
    "closure and opening defaults are recorded",
    clear.defaults.map((use) => use.key),
    ["grip.closure", "grip.open"],
  );
  const gripEvents: readonly IAutoMovieMotionEvent[] = clear.events.filter(
    (event) => event.name === "gripClosed" || event.name === "gripOpen",
  );
  TestValidator.equals(
    "one event for each grip transition",
    gripEvents.map((event) => event.name),
    ["gripClosed", "gripOpen"],
  );
  TestValidator.predicate(
    "grip events occur at the authored action seconds",
    nclose(gripEvents[0]!.time, contact, 1e-9) &&
      nclose(gripEvents[1]!.time, release, 1e-9),
  );
  expectIndex(
    "before closure",
    readClear(0, [], ["rightHand"], beneath),
    entryFlexion,
  );
  expectIndex(
    "halfway through closure",
    readClear(start + closure / 2, [], ["rightHand"], beneath),
    halfway,
  );
  expectIndex(
    "held at release",
    readClear(release, [], ["rightHand"], beneath),
    limit,
  );
  expectIndex(
    "halfway through opening",
    readClear(release + opening / 2, [], ["rightHand"], beneath),
    halfway,
  );
  expectIndex(
    "after opening",
    readClear((end + actionEnd) / 2, [], ["rightHand"], beneath),
    entryFlexion,
  );

  const refused: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => prepare({ ...box, shapes: [] }),
  );
  TestValidator.equals(
    "a prop with no solid refuses on the target",
    [refused?.kind, refused?.axis],
    ["affordance", "target"],
  );
}

/** Read one clinical flexion angle from the evaluated posture. */
function expectIndex(
  name: string,
  posture: IAutoMovieMotionHumanPosture,
  degrees: number,
): void {
  const angle: number | undefined = posture.joints.rightIndexProximal?.[0];
  TestValidator.predicate(
    name,
    angle !== undefined && nclose(angle, degrees, 1e-6),
  );
}
