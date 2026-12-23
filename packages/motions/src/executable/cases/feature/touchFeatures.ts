import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTouch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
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
        location: here(),
        performers: [{ subject: "a", body: "m-average" }],
        get composition() {
          const timing = stage.approachWithdraw ?? DEFAULT_APPROACH_WITHDRAW;
          return stood(0.3).play({
            id: "touch",
            location: here(),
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
          },
        ],
      }),
    ),
    ...(["right", "left"] as const).map(
      (dominant): IMotionFeatureCase => ({
        name: `touch-self-forehead-${dominant}-handed`,
        location: here(),
        performers: [
          { subject: "a", body: "m-average", dominance: { hand: dominant } },
        ],
        get composition() {
          const timing = stage.approachWithdraw ?? DEFAULT_APPROACH_WITHDRAW;
          return stood(0.3).play({
            id: "touch",
            location: here(),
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
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const timing = stage.approachWithdraw ?? DEFAULT_APPROACH_WITHDRAW;
        return stood(0.3).play({
          id: "touch",
          location: here(),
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
      // A slap that is meant to miss: the palm stays this far before the cheek and never on it.
      name: "touch-staged-miss",
      location: here(),
      performers: FACING_PAIR,
      get composition() {
        const timing = stage.timing ?? DEFAULT_TIMING;
        return [
          stood(0.4).play({
            id: "touch",
            location: here(),
            ...AutoMovieMotionHumanTouch.touch({
              ...timing,
              hands: [{
                side: "right", surface: "palm", target: { type: "site", entity: "b", site: "cheekLeft" },
                miss: { position: { x: 0, y: 0, z: MISS }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
              }],
            }),
          }),
          AutoMovieMotionHumanChain.subject("b").play(STAND_4),
        ];
      },
      promises: [
        orderedHold("a", "touch"),
        See.clearance(["a", "palmRight"], ["b", "cheekLeft"], held("a", "touch"), MISS),
      ],
    },
    // The heart is on the left whichever hand goes there.
    ...(["right", "left"] as const).map((side): IMotionFeatureCase => ({
      name: side === "right" ? "touch-hand-on-heart" : "touch-hand-on-heart-left",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const timing = stage.timing ?? DEFAULT_TIMING;
        return stood(0.3).play({
          id: "handOnHeart",
          location: here(),
          ...AutoMovieMotionHumanTouch.handOnHeart({ ...timing, side }),
        });
      },
      promises: [
        orderedHold("a", "handOnHeart"),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: side === "right" ? "palmRight" : "palmLeft" },
          b: { type: "region", subject: "a", region: "chestLeft" },
          during: held("a", "handOnHeart"),
          flat: true,
        },
      ],
    })),
    ...(["right", "left"] as const).map((side): IMotionFeatureCase => ({
      name: side === "right" ? "touch-blown-kiss" : "touch-blown-kiss-left",
      location: here(),
      performers: [{ subject: "a", body: "m-average" }],
      get composition() {
        const kiss = stage.blownKiss ?? DEFAULT_BLOWN_KISS;
        const send = stage.blownKissSend ?? DEFAULT_BLOWN_KISS_SEND;
        return stood(0.3)
          .play({
            id: "blownKiss",
            location: here(),
            ...AutoMovieMotionHumanTouch.blownKiss({ ...kiss, side }),
          })
          .play({
            id: "blownKissSend",
            location: here(),
            ...AutoMovieMotionHumanTouch.blownKissSend({ ...send, side }),
          });
      },
      promises: [
        orderedHold("a", "blownKiss", "send"),
        {
          type: "meet",
          a: { type: "region", subject: "a", region: side === "right" ? "indexPadRight" : "indexPadLeft" },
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
          a: { type: "region", subject: "a", region: side === "right" ? "palmRight" : "palmLeft" },
          b: { type: "region", subject: "a", region: "mouth" },
          during: held("a", "blownKissSend"),
          minimum: HAND_LENGTH,
        },
        // The palm goes along the send's heading to its frame.
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: side === "right" ? "palmRight" : "palmLeft" },
          b: { type: "world", point: SENT },
          during: held("a", "blownKissSend"),
        },
      ],
    })),
    ...PARTNER_TOUCHES.map(
      ({ name, region, kind, hand }): IMotionFeatureCase => ({
        name: `touch-partner-${name}`,
        location: here(),
        performers: FACING_PAIR,
        get composition() {
          const spec = stage.partnerTouch?.[kind] ?? DEFAULT_PARTNER_TOUCH[kind];
          return [
            stood(0.4)
              .play({
                id: "touch",
                location: here(),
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
          // A touch that strokes calls the end of its hold `strokeEnd`.
          orderedHold("a", "touch", kind === "pat" ? "strokeEnd" : "relax"),
          {
            type: "meet",
            a: { type: "region", subject: "a", region: hand },
            b: { type: "region", subject: "b", region },
            during: kind === "tap" ? held("a", "touch") : { type: "at", instants: [0, 0.5, 1].map(patted) },
          },
          // Between two pats the palm is off the shoulder, at the place the stroke goes to.
          ...(kind === "tap" ? [] : [{
            type: "apart" as const,
            a: { type: "region" as const, subject: "a", region: hand },
            b: { type: "region" as const, subject: "b", region },
            during: { type: "at" as const, instants: [0.25, 0.75].map(patted) },
            minimum: Math.hypot(PAT_AWAY.y, PAT_AWAY.z) - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          }]),
        ],
      }),
    ),
    {
      name: "touch-kiss-cheek",
      location: here(),
      performers: FACING_PAIR,
      get composition() {
        const timing = stage.timing ?? DEFAULT_TIMING;
        return [
          stood(0.4)
            .play({
              id: "kiss",
              location: here(),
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
        location: here(),
        performers: ARMS_LENGTH_PAIR,
        get composition() {
          return highFive(kind, 0.3, 0.3, stage.five ?? DEFAULT_FIVE);
        },
        promises: highFivePromises(kind),
      }),
    ),
    {
      // Each lifts a glass, and the two rims clink at one second between the shoulders and the hips.
      name: "touch-toast-glasses",
      location: here(),
      performers: ARMS_LENGTH_PAIR,
      get props() { return (["a", "b"] as const).map((subject) => glass(subject)); },
      get composition() {
        return highFive("toast", 0.3, 0.3, stage.five ?? DEFAULT_FIVE);
      },
      promises: [
        { type: "order", instants: [meeting("a"), rebound("a")] },
        { type: "last", from: meeting("a"), to: meeting("b"), minimum: 0, maximum: 0 },
        See.meets(See.siteOf("glass-a", "lip"), See.siteOf("glass-b", "lip"), See.at(meeting("a"))),
        See.past(See.siteOf("glass-a", "lip"), See.joint("a", "hips"), See.UP, See.at(meeting("a"))),
        ...(["a", "b"] as const).map((subject) => See.carries(subject, `glass-${subject}`, {
          type: "between", from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" },
        })),
      ],
    },
    {
      // The contact waits for the later partner: both fist bumps share one
      // second, and it falls after the second partner's 2 s stand.
      name: "touch-high-five-later-arrival",
      location: here(),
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

/** The wine glass that somebody holds by its body in the right hand from the first second. */
function glass(subject: "a" | "b"): IAutoMovieMotionPerformance.IProp {
  const id = `glass-${subject}`;
  return {
    ...socialActCase.loose(id, AutoMovieArchetypeDrinkware.create({
      location: here(), id, kind: "wineGlass", mass: 0.18, wall: 0.002,
    }, 1), socialActCase.at(0, 0, 0)),
    held: { subject, side: "right", site: "body" },
  };
}

/** Both partners lay hands, fists or rims on each other at one shared second. */
function highFive(
  kind: "high" | "low" | "fist" | "toast",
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
        location: here(),
        ...AutoMovieMotionHumanEveryday.stand({ hold: role === "initiator" ? first : second }),
      }),
      playing: {
        id: "highFive" as const,
        location: here(),
        ...AutoMovieMotionHumanTouch.highFive({
          ...five,
          participants: kind !== "toast" ? participants : [
            { ...participants[0], glass: { prop: "glass-a", rim: "lip" } },
            { ...participants[1], glass: { prop: "glass-b", rim: "lip" } },
          ],
          role,
          kind: FIVES[kind],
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
    ...heightOf(kind, See.socket("a", `${side}Right`)),
  ];
}

const FIVES = { high: "highFive", low: "lowFive", fist: "fistBump", toast: "toast" } as const;

/** Over the shoulders, about the hips, or between the two. */
function heightOf(kind: "high" | "low" | "fist", hand: IMotionFeaturePoint): readonly IMotionFeaturePromise[] {
  const met = See.at(meeting("a"));
  const shoulder = See.joint("a", "rightUpperArm");
  const hips = See.joint("a", "hips");
  switch (kind) {
    case "high": return [See.past(hand, shoulder, See.UP, met)];
    case "low": return [See.past(["a", "sternum"], hand, See.UP, met)];
    case "fist": return [See.past(shoulder, hand, See.UP, met), See.past(hand, hips, See.UP, met)];
  }
}

/** A share of the way through the pats: down at every whole one of the two and up between. */
function patted(share: number): IMotionFeatureCase.Instant {
  return {
    type: "share", share,
    from: { type: "event", subject: "a", event: "ready", action: "touch" },
    to: { type: "event", subject: "a", event: "strokeEnd", action: "touch" },
  };
}

/** Metres of the staged miss, off the skin of the cheek. */
const MISS: number = 0.06;

/** Where a pat lifts to from the shoulder, metres in the world's axes. */
const PAT_AWAY = { x: 0, y: 0.08, z: -0.05 } as const;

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
    location: here(),
    ...AutoMovieMotionHumanEveryday.stand({ hold }),
  });
}

/** The partner who only stands while the first performer acts. */
const STAND_4 = {
  id: "stand",
  location: here(),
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

/** Where the palm opens to, metres: ahead of the mouth and under the eyes. */
const SENT: IAutoMovieVector3 = { x: 0, y: 1.5, z: 0.5 };

const DEFAULT_BLOWN_KISS_SEND: NonNullable<ITouchStage["blownKissSend"]> = {
  approach: 0.35,
  hold: 0.25,
  withdraw: 0.4,
  to: {
    type: "world",
    transform: { position: SENT, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  },
};

const DEFAULT_PARTNER_TOUCH: NonNullable<ITouchStage["partnerTouch"]> = {
  pat: {
    approach: 0.4,
    hold: 0.7,
    withdraw: 0.4,
    delay: 0.15,
    repeat: {
      count: 2,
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
            transform: { position: PAT_AWAY, rotation: { x: 0, y: 0, z: 0, w: 1 } },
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
