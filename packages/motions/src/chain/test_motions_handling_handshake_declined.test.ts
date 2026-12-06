import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanExchange,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../../../tooling/test-runner/src/support/motions/assertTakeClean";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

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
export async function test_motions_handling_handshake_declined(): Promise<void> {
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
    TestValidator.equals(
      `${segment.context.subject} publishes only the shared cues`,
      segment.motion.events.map(({ name }) => name),
      ["ready", "relax"],
    );
    TestValidator.predicate(
      `${segment.context.subject} has no clasp or grip`,
      segment.motion.decisive === undefined &&
        segment.motion.contacts.every(({ kind }) => kind !== "grip"),
    );
  }
  const ready: number = offer.offset + offer.motion.events[0]!.time;
  const relax: number = offer.offset + offer.motion.events[1]!.time;
  TestValidator.predicate(
    "both roles share an ordered approach and dwell",
    ready > offer.entryTime &&
      relax > ready &&
      nclose(ready, refusal.offset + refusal.motion.events[0]!.time, SECONDS_ERROR) &&
      nclose(relax, refusal.offset + refusal.motion.events[1]!.time, SECONDS_ERROR),
  );

  const offeredHand: (t: number) => IAutoMovieVector3 = rightHand(
    take,
    "offerer",
  );
  const refusingHand: (t: number) => IAutoMovieVector3 = rightHand(
    take,
    "refuser",
  );
  TestValidator.predicate(
    "only the offering hand leaves its entry pose and returns to it",
    AutoMovieEngineVector3.distance(offeredHand(offer.entryTime), offeredHand(ready)) > 0.1 &&
      AutoMovieEngineVector3.distance(refusingHand(refusal.entryTime), refusingHand(ready)) < 1e-6 &&
      AutoMovieEngineVector3.distance(offeredHand(offer.entryTime), offeredHand(offer.end)) < 0.005,
  );
  assertTakeClean("declined handshake", take);
}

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
