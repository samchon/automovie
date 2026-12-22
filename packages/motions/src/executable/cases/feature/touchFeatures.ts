import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTouch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Timing = Pick<AutoMovieMotionHumanTouch.ITouch, "approach" | "hold" | "withdraw">;

interface ITouchStage {
  approachWithdraw?: Pick<Timing, "approach" | "withdraw">;
  timing?: Timing;
  blownKiss?: Pick<Timing, "approach" | "hold">;
  blownKissSend?: Timing & { to: IAutoMovieMotionFrameTarget };
  partnerTouch?: Record<
    "pat" | "tap",
    Timing & { delay?: number; repeat?: AutoMovieMotionHumanTouch.IHand["repeat"] }
  >;
  five?: Timing & { width: number };
}

/**
 * A hand is laid on a place of a partner or of the performer's own body, stays
 * there from `ready` to `relax`, and the high five and the kiss meet at one
 * shared second.
 */
export function touchFeatures(stage: ITouchStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...SELF_REGIONS.map(
      (region): IMotionFeatureCase => ({
        name: `touch-self-fingertips-${region}`,
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 20, column: 9 },
        performers: [{ subject: "a", body: "m-average" }],
        get composition() {
          const timing = stage.approachWithdraw ?? DEFAULT_APPROACH_WITHDRAW;
          return stood(0.3).play({
            id: "touch",
            location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 24, column: 11 },
            ...AutoMovieMotionHumanTouch.touch({
              ...timing,
              hands: [{ side: "right", surface: "indexTip", shape: "point", target: { type: "site", site: region } }],
              hold: 0.15,
            }),
          });
        },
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
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 47, column: 9 },
        performers: [
          { subject: "a", body: "m-average", dominance: { hand: dominant } },
        ],
        get composition() {
          const timing = stage.approachWithdraw ?? DEFAULT_APPROACH_WITHDRAW;
          return stood(0.3).play({
            id: "touch",
            location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 53, column: 11 },
            ...AutoMovieMotionHumanTouch.touch({
              ...timing,
              hands: [{ side: dominant, surface: "palm", target: { type: "site", site: "forehead" } }],
              hold: 0.4,
            }),
          });
        },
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
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 88, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const timing = stage.approachWithdraw ?? DEFAULT_APPROACH_WITHDRAW;
        return stood(0.3).play({
          id: "touch",
          location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 92, column: 9 },
          ...AutoMovieMotionHumanTouch.touch({
            ...timing,
            hands: [{ side: "right", surface: "palm", target: { type: "site", site: "forearmLeft" } }],
            hold: 0.4,
          }),
        });
      },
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
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 110, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const timing = stage.timing ?? DEFAULT_TIMING;
        return stood(0.3).play({
          id: "handOnHeart",
          location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 114, column: 9 },
          ...AutoMovieMotionHumanTouch.handOnHeart(timing),
        });
      },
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
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 129, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const kiss = stage.blownKiss ?? DEFAULT_BLOWN_KISS;
        const send = stage.blownKissSend ?? DEFAULT_BLOWN_KISS_SEND;
        return stood(0.3)
          .play({
            id: "blownKiss",
            location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 134, column: 11 },
            ...AutoMovieMotionHumanTouch.blownKiss(kiss),
          })
          .play({
            id: "blownKissSend",
            location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 139, column: 11 },
            ...AutoMovieMotionHumanTouch.blownKissSend(send),
          });
      },
      promises: [
        orderedHold("a", "blownKiss", "send"),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: "indexTipRight" },
          b: { type: "region", subject: "a", region: "mouth" },
          during: held("a", "blownKiss", "send"),
        },
        // The send follows the tap, and the hand leaves the lips for it.
        {
          type: "order",
          instants: [
            { type: "event", subject: "a", event: "send", action: "blownKiss" },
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
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 175, column: 9 },
        performers: FACING_PAIR,
        get composition() {
          const spec = stage.partnerTouch?.[kind] ?? DEFAULT_PARTNER_TOUCH[kind];
          return [
            stood(0.4)
              .play({
                id: "touch",
                location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 181, column: 15 },
                ...AutoMovieMotionHumanTouch.touch({
                  approach: spec.approach,
                  hold: spec.hold,
                  withdraw: spec.withdraw,
                  hands: [{
                    side: hand === "palmLeft" ? "left" : "right",
                    surface: "palm",
                    target: { type: "site", entity: "b", site: region },
                    ...(spec.delay === undefined ? {} : { delay: spec.delay }),
                    ...(spec.repeat === undefined ? {} : { repeat: spec.repeat }),
                  }],
                }),
              }),
            AutoMovieMotionHumanChain.subject("b").play(STAND_4),
          ];
        },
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
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 208, column: 7 },
      performers: FACING_PAIR,
      get composition() {
        const timing = stage.timing ?? DEFAULT_TIMING;
        return [
          stood(0.4)
            .play({
              id: "kiss",
              location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 214, column: 13 },
              ...AutoMovieMotionHumanTouch.kiss({
                ...timing,
                target: { type: "site", entity: "b", site: "cheekRight" },
              }),
            }),
          AutoMovieMotionHumanChain.subject("b").play(STAND_4),
        ];
      },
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
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 232, column: 9 },
        performers: ARMS_LENGTH_PAIR,
        get composition() {
          return highFive(kind, 0.3, 0.3, stage.five ?? DEFAULT_FIVE);
        },
        promises: highFivePromises(kind),
      }),
    ),
    {
      // The contact waits for the later partner: both fist bumps share one
      // second, and it falls after the second partner's 2 s stand.
      name: "touch-high-five-later-arrival",
      location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 242, column: 7 },
      performers: ARMS_LENGTH_PAIR,
      get composition() {
        return highFive("fist", 0.3, 2, stage.five ?? DEFAULT_FIVE);
      },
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
  five: NonNullable<ITouchStage["five"]>,
): IMotionFeatureCase["composition"] {
  const participants: AutoMovieMotionHumanTouch.IFive["participants"] = [
    { performer: "a", action: "highFive", role: "initiator", side: "right" },
    { performer: "b", action: "highFive", role: "responder", side: "right" },
  ];
  return AutoMovieMotionHumanChain.together(
    participants.map(({ performer, role }) => ({
      chain: AutoMovieMotionHumanChain.subject(performer).play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 272, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: role === "initiator" ? first : second }),
      }),
      playing: {
        id: "highFive" as const,
        location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 277, column: 9 },
        ...AutoMovieMotionHumanTouch.highFive({
          ...five,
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

/** The `ready` instant to the leave instant (`relax` by default) of an action. */
function held(subject: string, action: string, leave: string = "relax"): IMotionFeatureCase.Span {
  return {
    type: "between",
    from: { type: "event", subject, event: "ready", action },
    to: { type: "event", subject, event: leave, action },
  };
}

/** `ready` comes before the leave instant (`relax` by default). */
function orderedHold(subject: string, action: string, leave: string = "relax"): IMotionFeaturePromise {
  return {
    type: "order",
    instants: [
      { type: "event", subject, event: "ready", action },
      { type: "event", subject, event: leave, action },
    ],
  };
}

/** A standing chain of the first performer. */
function stood(hold: number): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "stand",
    location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 341, column: 5 },
    ...AutoMovieMotionHumanEveryday.stand({ hold }),
  });
}

/** The partner who only stands while the first performer acts. */
const STAND_4 = {
  id: "stand",
  location: { file: "packages/motions/src/executable/cases/feature/touchFeatures.ts", line: 349, column: 3 },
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

const DEFAULT_APPROACH_WITHDRAW: NonNullable<ITouchStage["approachWithdraw"]> = {
  approach: 0.4,
  withdraw: 0.4,
};

const DEFAULT_TIMING: Timing = {
  approach: 0.45,
  hold: 0.4,
  withdraw: 0.45,
};

const DEFAULT_BLOWN_KISS: NonNullable<ITouchStage["blownKiss"]> = {
  approach: 0.4,
  hold: 0.25,
};

const DEFAULT_BLOWN_KISS_SEND: NonNullable<ITouchStage["blownKissSend"]> = {
  approach: 0.35,
  hold: 0.25,
  withdraw: 0.4,
  to: {
    type: "world",
    transform: {
      position: { x: -0.1, y: 1.5, z: 0.55 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  },
};

const DEFAULT_PARTNER_TOUCH: NonNullable<ITouchStage["partnerTouch"]> = {
  pat: {
    approach: 0.4,
    hold: 0.3,
    withdraw: 0.4,
    delay: 0.15,
    repeat: {
      count: 2,
      cycleSeconds: 0.35,
      stroke: {
        type: "between",
        from: {
          effector: { type: "hand", side: "right", surface: "palm" },
          target: { type: "site", entity: "b", site: "shoulderLeft" },
        },
        to: {
          effector: { type: "hand", side: "right", surface: "palm" },
          target: {
            type: "offset",
            of: { type: "site", entity: "b", site: "shoulderLeft" },
            axes: "world",
            transform: { position: { x: 0, y: 0.08, z: -0.05 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
        },
      },
    },
  },
  tap: { approach: 0.35, hold: 0.2, withdraw: 0.35, delay: 0.15 },
};

const DEFAULT_FIVE: NonNullable<ITouchStage["five"]> = {
  approach: 0.4,
  hold: 0.2,
  withdraw: 0.4,
  width: 0.09,
};
