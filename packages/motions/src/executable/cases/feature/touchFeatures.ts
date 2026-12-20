import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTouch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A hand is laid on a place of a partner or of the performer's own body, stays
 * there from `ready` to `relax`, and the high five and the kiss meet at one
 * shared second.
 */
export function touchFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...SELF_REGIONS.map(
      (region): IMotionFeatureCase => ({
        name: `touch-self-fingertips-${region}`,
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 20, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        composition: stood(0.3).play({
          id: "touch",
          location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 24, column: 11 },
          ...AutoMovieMotionHumanTouch.touch({
            target: { kind: "self", region },
            hand: "right",
            kind: "hold",
            effector: "fingertips",
            hold: 0.15,
            site: { type: "reach", within: SITE_RADIUS },
          }),
        }),
        promises: [
          orderedHold("a", "touch"),
          {
            type: "meet",
            a: { type: "region", subject: "a", region: "indexTipRight" },
            b: { type: "region", subject: "a", region },
            during: held("a", "touch"),
            // The site rule lands the tip within its radius of the region, and
            // the audit's contact skin allows a fingertip's pad beyond it.
            within: SITE_RADIUS + PAD,
          },
        ],
      }),
    ),
    ...(["right", "left"] as const).map(
      (dominant): IMotionFeatureCase => ({
        name: `touch-self-forehead-${dominant}-handed`,
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 51, column: 9 },
        performers: [
          { subject: "a", body: "m-average", dominance: { hand: dominant } },
        ],
        composition: stood(0.3).play({
          id: "touch",
          location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 57, column: 11 },
          ...AutoMovieMotionHumanTouch.touch({
            target: { kind: "self", region: "forehead" },
            kind: "hold",
            hold: 0.4,
          }),
        }),
        promises: [
          orderedHold("a", "touch"),
          {
            type: "meet",
            a: {
              type: "region",
              subject: "a",
              region: dominant === "right" ? "palmRight" : "palmLeft",
            },
            b: { type: "region", subject: "a", region: "forehead" },
            during: held("a", "touch"),
          },
          {
            type: "apart",
            a: {
              type: "region",
              subject: "a",
              region: dominant === "right" ? "palmLeft" : "palmRight",
            },
            b: { type: "region", subject: "a", region: "forehead" },
            during: held("a", "touch"),
            minimum: HAND_LENGTH,
          },
        ],
      }),
    ),
    {
      name: "touch-self-forearm-presented",
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 92, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: stood(0.3).play({
        id: "touch",
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 96, column: 9 },
        ...AutoMovieMotionHumanTouch.touch({
          target: { kind: "self", region: "forearmLeft" },
          hand: "right",
          kind: "hold",
          hold: 0.4,
        }),
      }),
      promises: [
        orderedHold("a", "touch"),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "region", subject: "a", region: "forearmLeft" },
          during: held("a", "touch"),
        },
      ],
    },
    {
      name: "touch-hand-on-heart",
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 116, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: stood(0.3).play({
        id: "handOnHeart",
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 120, column: 9 },
        ...AutoMovieMotionHumanTouch.handOnHeart({}),
      }),
      promises: [
        orderedHold("a", "handOnHeart"),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "region", subject: "a", region: "chestLeft" },
          during: held("a", "handOnHeart"),
        },
      ],
    },
    {
      name: "touch-blown-kiss",
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 135, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: stood(0.3)
        .play({
          id: "blownKiss",
          location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 140, column: 11 },
          ...AutoMovieMotionHumanTouch.blownKiss({}),
        })
        .play({
          id: "blownKissSend",
          location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 145, column: 11 },
          ...AutoMovieMotionHumanTouch.blownKissSend({}),
        }),
      promises: [
        orderedHold("a", "blownKiss"),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "indexTipRight" },
          b: { type: "region", subject: "a", region: "mouth" },
          during: held("a", "blownKiss"),
        },
        // The send follows the tap, and the hand leaves the lips for it.
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "relax", action: "blownKiss" },
            {
              type: "event",
              subject: "a",
              event: "ready",
              action: "blownKissSend",
            },
          ],
        },
        {
          type: "apart",
          a: { type: "region", subject: "a", region: "palmRight" },
          b: { type: "region", subject: "a", region: "mouth" },
          during: held("a", "blownKissSend"),
          minimum: HAND_LENGTH,
        },
      ],
    },
    ...PARTNER_TOUCHES.map(
      ({ name, region, kind, hand }): IMotionFeatureCase => ({
        name: `touch-partner-${name}`,
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 181, column: 9 },
        performers: FACING_PAIR,
        composition: [
          stood(0.4)
            .play({
              id: "touch",
              location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 187, column: 15 },
              ...AutoMovieMotionHumanTouch.touch({
                target: { kind: "person", subject: "b", region },
                kind,
              }),
            }),
          AutoMovieMotionHumanChain.subject("b").play(STAND_4),
        ],
        promises: [
          orderedHold("a", "touch"),
          {
            type: "meet",
            a: { type: "region", subject: "a", region: hand },
            b: { type: "region", subject: "b", region },
            during: {
              type: "at",
              instants: [
                { type: "event", subject: "a", event: "ready", action: "touch" },
                { type: "event", subject: "a", event: "relax", action: "touch" },
              ],
            },
          },
        ],
      }),
    ),
    {
      name: "touch-kiss-cheek",
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 214, column: 7 },
      performers: FACING_PAIR,
      composition: [
        stood(0.4)
          .play({
            id: "kiss",
            location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 220, column: 13 },
            ...AutoMovieMotionHumanTouch.kiss({ partner: "b", region: "cheekRight" }),
          }),
        AutoMovieMotionHumanChain.subject("b").play(STAND_4),
      ],
      promises: [
        orderedHold("a", "kiss"),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "mouth" },
          b: { type: "region", subject: "b", region: "cheekRight" },
          during: held("a", "kiss"),
        },
      ],
    },
    ...(["high", "low", "fist"] as const).map(
      (kind): IMotionFeatureCase => ({
        name: `touch-high-five-${kind}`,
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 238, column: 9 },
        performers: ARMS_LENGTH_PAIR,
        composition: highFive(kind, 0.3, 0.3),
        promises: highFivePromises(kind),
      }),
    ),
    {
      // The contact waits for the later partner: both fist bumps share one
      // second, and it falls after the second partner's 2 s stand.
      name: "touch-high-five-later-arrival",
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 248, column: 7 },
      performers: ARMS_LENGTH_PAIR,
      composition: highFive("fist", 0.3, 2),
      promises: [
        ...highFivePromises("fist"),
        {
          type: "last",
          from: { type: "film", bound: "start" },
          to: meeting("a"),
          minimum: 2,
        },
      ],
    },
  ];
}

/** Both partners lay hands or fists on each other at one shared second. */
function highFive(
  kind: "high" | "low" | "fist",
  first: number,
  second: number,
): IMotionFeatureCase["composition"] {
  const participants: AutoMovieMotionHumanTouch.IFive["participants"] = [
    { performer: "a", action: "highFive", role: "initiator", side: "right" },
    { performer: "b", action: "highFive", role: "responder", side: "right" },
  ];
  return AutoMovieMotionHumanChain.together(
    participants.map(({ performer, role }) => ({
      chain: AutoMovieMotionHumanChain.subject(performer).play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 278, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: role === "initiator" ? first : second }),
      }),
      playing: {
        id: "highFive" as const,
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 283, column: 9 },
        ...AutoMovieMotionHumanTouch.highFive({
          participants, role,
          kind: kind === "high" ? "highFive" : kind === "low" ? "lowFive" : "fistBump",
        }),
      },
    })),
  );
}

/**
 * The two hands meet at the shared `meet` second, from the earlier partner to
 * the later, and part by `rebound`.
 */
function highFivePromises(
  kind: "high" | "low" | "fist",
): readonly IMotionFeaturePromise[] {
  const side: "palm" | "fist" = kind === "fist" ? "fist" : "palm";
  return [
    { type: "order", instants: [meeting("a"), rebound("a")] },
    { type: "last", from: meeting("a"), to: meeting("b"), minimum: 0, maximum: 0 },
    {
      type: "meet",
      a: { type: "socket", subject: "a", socket: `${side}Right` },
      b: { type: "socket", subject: "b", socket: `${side}Right` },
      during: { type: "at", instants: [meeting("a")] },
    },
  ];
}

/** An event of a partner's high five. */
function meeting(subject: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event: "meet", action: "highFive" };
}

/** The partner's parting from the high five. */
function rebound(subject: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event: "rebound", action: "highFive" };
}

/** The `ready` instant to the `relax` instant of an action of `a`. */
function held(subject: string, action: string): IMotionFeatureCase.Span {
  return {
    type: "between",
    from: { type: "event", subject, event: "ready", action },
    to: { type: "event", subject, event: "relax", action },
  };
}

/** `ready` comes before `relax`. */
function orderedHold(subject: string, action: string): IMotionFeaturePromise {
  return {
    type: "order",
    instants: [
      { type: "event", subject, event: "ready", action },
      { type: "event", subject, event: "relax", action },
    ],
  };
}

/** A standing chain of the first performer. */
function stood(hold: number): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "stand",
    location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 347, column: 5 },
    ...AutoMovieMotionHumanEveryday.stand({ hold }),
  });
}

/** The partner who only stands while the first performer acts. */
const STAND_4 = {
  id: "stand",
  location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 355, column: 3 },
  ...AutoMovieMotionHumanEveryday.stand({ hold: 4 }),
} as const;

/** Two average people 0.45 m apart, face to face. */
const FACING_PAIR: IMotionFeatureCase["performers"] = [
  { subject: "a", body: "m-average" },
  {
    subject: "b",
    body: "m-average",
    at: { x: 0, y: 0, z: 0.45 },
    yaw: 180,
  },
];

/** Two average people 0.6 m apart, face to face, an arm's length for a bump. */
const ARMS_LENGTH_PAIR: IMotionFeatureCase["performers"] = [
  { subject: "a", body: "m-average" },
  {
    subject: "b",
    body: "m-average",
    at: { x: 0, y: 0, z: 0.6 },
    yaw: 180,
  },
];

/**
 * A touch of the partner's shoulder, and the hand that lays it: the palm of the
 * hand on the far side of the partner, as a person facing them uses.
 */
const PARTNER_TOUCHES: readonly {
  name: string;
  region: AutoMovieHumanoidRegion;
  kind: "pat" | "tap";
  hand: "palmLeft" | "palmRight";
}[] = [
  { name: "pat-shoulderLeft", region: "shoulderLeft", kind: "pat", hand: "palmRight" },
  { name: "tap-shoulderLeft", region: "shoulderLeft", kind: "tap", hand: "palmRight" },
  { name: "tap-shoulderRight", region: "shoulderRight", kind: "tap", hand: "palmLeft" },
];

/** Places on the performer's own face and trunk the fingertips reach. */
const SELF_REGIONS: readonly AutoMovieHumanoidRegion[] = [
  "forehead",
  "sternum",
  "shoulderRight",
];

/** The radius the site rule lands the fingertip within, in metres. */
const SITE_RADIUS: number = 0.06;

/** The fingertip pad allowed beyond that radius, in metres. */
const PAD: number = 0.01;

/**
 * The other palm lies at least this far from the forehead, in metres: a hand's
 * length of the average man (about 0.19), rounded down.
 */
const HAND_LENGTH: number = 0.15;
