import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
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
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanWork,
  IAutoMovieMotionMeeting,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanClearance,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";
import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import {
  assertTakeClean,
} from "../internal/test/motions/authoring/assertTakeClean";
import { captureRefusal } from "../internal/test/motions/captureRefusal";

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
describe("handling handshake offer entry", () => {
  /** Read a displayed joint centre in world metres. */
  function position(bones: IAutoMovieResolvedBones, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
  }

  /** Coincident joint centres are compared within one tenth of a millimetre. */
  const POSITION_ERROR: number = 0.0001;

  test("A declined offer leaves and regains the displayed hand pose", async () => {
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
      assert.deepEqual(fits, 1, "one fit of the offered hand");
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
        assert.ok(clearance(at, time)[0]!.distance >= -AutoMovieEngineFilmTolerance.SELF, `the ring clears its own thigh at ${time} s`);
        assert.ok(vclose(
            position(bones, "leftHand"),
            position(initial, "leftHand"),
            POSITION_ERROR,
          ), `the passive wrist stays entered at ${time} s`);
        if (time === seconds[0] || time === seconds.at(-1))
          for (const bone of ["rightHand", "rightRingDistal"] as const)
            assert.ok(vclose(position(bones, bone), position(initial, bone), POSITION_ERROR), `${bone} recovers the entry at ${time} s`);
        if (time === ready || time === relax) {
          const wrist = bones[AutoMovieEngineBoneIndex.rightHand]!;
          const palm: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint({
            position: wrist.worldPosition,
            rotation: wrist.worldRotation,
          })(body.surfaces.sockets.palmRight.point);
          assert.ok(AutoMovieEngineVector3.distance(palm, site) <= AutoMovieEngineFilmTolerance.SITE, "the displayed palm meets the offer site");
        }
      }
      for (const time of [relax! + approach / 2, approach / 2, ready!, relax!])
        read(time, [], undefined, posture);
      assert.deepEqual(fits, 1, "the same fit serves shuffled playback");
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
    assert.ok(vclose(
        position(body.poseResolution.resolveMap(display(still)), "rightHand"),
        position(standBones, "rightHand"),
        POSITION_ERROR,
      ), "the refusal keeps the entered wrist");

    function checkRole(motion: IAutoMovieMotionHumanPrepared): void {
      assert.deepEqual(motion.events.map(({ name }) => name), ["ready", "relax"], "the cues name only the declined offer");
      assert.ok(nclose(offset + motion.events[0]!.time, meeting.instants.stroke, 1e-9) &&
          nclose(offset + motion.events[1]!.time, meeting.instants.relax, 1e-9) &&
          nclose(motion.end, 2 * approach + hold, 1e-9), "the shared clock stays in film seconds");
      assert.deepEqual(motion.contacts.map(({ part, kind, support }) => [
          part,
          kind,
          support.kind,
        ]), [
          ["leftFoot", "plant", "ground"],
          ["rightFoot", "plant", "ground"],
        ], "both feet stay planted and neither role grips");
      assert.deepEqual(motion.decisive, undefined, "there is no decisive grip");
    }
  });
});

describe("handling handshake declined", () => {
  const SECONDS_ERROR: number = 1e-9;

  /** Read the displayed right wrist at a film second. */
  function rightHand(
    take: AutoMovieMotionHumanPerformance,
    subject: string,
  ): (t: number) => IAutoMovieVector3 {
    const bones: ReturnType<AutoMovieMotionHumanPerformance["bones"]> = take.bones(
      subject,
    );
    return (t: number): IAutoMovieVector3 =>
      bones(t)[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  }

  /**
   * Check a declined handshake on the shared clock and in the displayed take.
   *
   * Scenarios:
   *
   * 1. Both roles cue `ready` and `relax` at the same film seconds. Neither
   *    publishes a clasp, closure, release or grip window.
   * 2. At `ready` the offerer's hand has travelled more than 100 mm and the
   *    refuser keeps its entry pose. At the end the offered hand is back.
   * 3. The prepared take passes the shipped 24 Hz motion verdicts.
   */
  test("Check a declined handshake on the shared clock and in the displayed take", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const take: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "declined-handshake",
        performers: [
          {
            subject: "offerer",
            body,
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            proficiency: { type: "level", level: "trained" },
          },
          {
            subject: "refuser",
            body,
            at: { x: 0, y: 0, z: 0.8 },
            yaw: 180,
            proficiency: { type: "level", level: "trained" },
          },
        ],
        composition: AutoMovieMotionHumanChain.together<
          readonly [
            AutoMovieMotionHumanExchange.IHandshakeParams,
            AutoMovieMotionHumanExchange.IHandshakeParams,
          ]
        >([
          {
            chain: AutoMovieMotionHumanChain.subject("offerer"),
            playing: {
              name: "handshake",
              template: AutoMovieMotionHumanExchange.handshake,
              params: { partner: "refuser", outcome: "offer" },
            },
          },
          {
            chain: AutoMovieMotionHumanChain.subject("refuser"),
            playing: {
              name: "handshake",
              template: AutoMovieMotionHumanExchange.handshake,
              params: { partner: "offerer", outcome: "refuse" },
            },
          },
        ]).node,
      });
    const offer: IAutoMovieMotionHumanSegment = take.segments("offerer")[0]!;
    const refusal: IAutoMovieMotionHumanSegment = take.segments("refuser")[0]!;
    for (const segment of [offer, refusal]) {
      assert.deepStrictEqual(segment.motion.events.map(({ name }) => name), ["ready", "relax"], `${segment.context.subject} publishes only the shared cues`);
      assert.ok(segment.motion.decisive === undefined &&
          segment.motion.contacts.every(({ kind }) => kind !== "grip"), `${segment.context.subject} has no clasp or grip`);
    }
    const ready: number = offer.offset + offer.motion.events[0]!.time;
    const relax: number = offer.offset + offer.motion.events[1]!.time;
    assert.ok(ready > offer.entryTime &&
        relax > ready &&
        nclose(ready, refusal.offset + refusal.motion.events[0]!.time, SECONDS_ERROR) &&
        nclose(relax, refusal.offset + refusal.motion.events[1]!.time, SECONDS_ERROR), "both roles share an ordered approach and dwell");

    const offeredHand: (t: number) => IAutoMovieVector3 = rightHand(
      take,
      "offerer",
    );
    const refusingHand: (t: number) => IAutoMovieVector3 = rightHand(
      take,
      "refuser",
    );
    assert.ok(AutoMovieEngineVector3.distance(offeredHand(offer.entryTime), offeredHand(ready)) > 0.1 &&
        AutoMovieEngineVector3.distance(refusingHand(refusal.entryTime), refusingHand(ready)) < 1e-6 &&
        AutoMovieEngineVector3.distance(offeredHand(offer.entryTime), offeredHand(offer.end)) < 0.005, "only the offering hand leaves its entry pose and returns to it");
    assertTakeClean("declined handshake", take);
  });
});

describe("handling receive kept offer", () => {
  const SECONDS_ERROR: number = 1e-9;

  /**
   * Pin the events and custody of both roles when the giver keeps the prop.
   *
   * Scenarios:
   *
   * 1. Withdrawal ends the offer at film 3 s. The receiving hand stops short
   *    at that second and returns without gripping.
   * 2. Decline holds the offer to film 3.5 s. The receiver adds no action event
   *    or grip. Both outcomes leave the mug held on the giver's right.
   * 3. The cuts from the offer's end keep the grip for both stand and walk.
   * 4. A named grip absent from the mug is refused on `handle`.
   */
  test("Pin the events and custody of both roles when the giver keeps the prop", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const shoulder: IAutoMovieVector3 = body.poseResolution.resolveMap(
      entry.entry.pose,
    )[
      AutoMovieEngineBoneIndex.rightUpperArm
    ]!.worldPosition;
    const contact: IAutoMovieVector3 = {
      x: shoulder.x,
      y: shoulder.y - 0.32,
      z: shoulder.z + 0.27,
    };
    const met: IAutoMovieMotionMeeting = {
      kind: "handover",
      frame: { origin: { x: 0, y: 0, z: 0 }, yaw: 0 },
      roles: [
        { name: "giver", subject: "a" },
        { name: "receiver", subject: "b" },
      ],
      contacts: { giver: contact, receiver: contact },
      normals: { giver: { x: 0, y: -1, z: 0 }, receiver: { x: 0, y: 1, z: 0 } },
      instants: { ready: 3, stroke: 3, relax: 3.5 },
      solid: true,
    };
    const mug: ReturnType<typeof AutoMovieMotionHumanObject.prop> =
      AutoMovieMotionHumanObject.prop(
        "mug",
        AutoMovieArchetypeDrinkware.create({ id: "mug", kind: "mug" }),
        { at: contact, yaw: 0 },
      );
    const site = { prop: "mug", handle: "handle" };
    const outcomes: readonly AutoMovieMotionHumanExchange.RetainedOutcome[] = [
      "withdraw",
      "decline",
    ];
    for (const outcome of outcomes) {
      const from: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IHandOverParams> =
        motionActionContext(
          body,
          { ...site, to: "b", outcome },
          {
            offset: 2,
            subject: "a",
            holds: { right: "mug" },
            props: [mug],
            meeting: () => met,
          },
        );
      const to: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExchange.IReceiveParams> =
        motionActionContext(
          body,
          { ...site, partner: "a", outcome },
          {
            offset: 2,
            subject: "b",
            props: [mug],
            meeting: () => met,
          },
        );
      const giver: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanExchange.handOver(
        from,
      );
      const receiver: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanExchange.receive(
        to,
      );
      const withdrawing: boolean = outcome === "withdraw";
      assert.deepStrictEqual(giver.events.map(({ name }) => name), ["offered", "offerEnd"], `${outcome} giver events`);
      assert.deepStrictEqual(receiver.events.map(({ name }) => name), withdrawing ? ["stopped"] : [], `${outcome} receiver events`);
      assert.ok(nclose(giver.events[0]!.time, 1, SECONDS_ERROR) &&
          nclose(giver.events[1]!.time, withdrawing ? 1 : 1.5, SECONDS_ERROR) &&
          nclose(giver.end, withdrawing ? 2 : 2.5, SECONDS_ERROR) &&
          nclose(receiver.end, giver.end, SECONDS_ERROR) &&
          (!withdrawing || nclose(receiver.events[0]!.time, 1, SECONDS_ERROR)), `${outcome} uses the shared clock`);
      assert.ok(giver.decisive === "offered" &&
          giver.holds.some(({ prop, side }) => prop === "mug" && side === "right") &&
          giver.contacts.some(({ kind, part, start, end, support }) =>
            kind === "grip" &&
            part === "rightHand" &&
            support.kind === "prop" &&
            support.subject === "mug" &&
            nclose(start, 0, SECONDS_ERROR) &&
            nclose(end, 1, SECONDS_ERROR),
          ) &&
          receiver.holds.length === 0 &&
          receiver.contacts.every(({ kind }) => kind !== "grip"), `${outcome} keeps the giver's grip through the return`);
      for (const cut of [giver.interrupts.stand, giver.interrupts.walk])
        assert.ok(cut?.[0]?.window.start === "offerEnd" && cut[0].keep?.includes("grip") === true, `${outcome} cut preserves custody from offerEnd`);
      if (withdrawing)
        assert.ok(receiver.defaults.some(({ key }) => key === "place.setback"), "withdrawal reports its short reach");
      const missing: AutoMovieMotionHumanRefusal | null = captureRefusal(
        AutoMovieMotionHumanRefusal,
        () =>
          AutoMovieMotionHumanExchange.handOver({
            ...from,
            params: { ...from.params, handle: "missing" },
          }),
      );
      assert.ok(missing?.kind === "affordance" && missing.axis === "handle", "a missing grip is refused on handle");
    }
  });
});
