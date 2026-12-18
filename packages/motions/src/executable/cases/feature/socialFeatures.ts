import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTouch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import { AutoMovieMotionHumanSocial } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * One person acts on a partner who stands still, or two partners meet at one
 * shared second: the mouth reaches the ear, the cheek or the forehead, a palm
 * rests, presses or flicks on a shoulder, and two hands or fists meet and part.
 */
export function socialFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...KISSES.map(
      ({ name, template, region }): IMotionFeatureCase => ({
        name: `social-${name}`,
        performers: FACING_PAIR,
        composition: stood(0.4)
          .play({
            name,
            template,
            params: { partner: "b", ...(name === "whisper" ? {} : { region }) },
          } as never)
          .with(AutoMovieMotionHumanChain.subject("b").play(STAND_4)).node,
        promises: [
          orderedHold("a", name),
          {
            type: "meet",
            a: { type: "region", subject: "a", region: "mouth" },
            b: { type: "region", subject: "b", region },
            during: held("a", name),
          },
        ],
      }),
    ),
    ...PALMS.map(
      ({ name, template, hand, effector }): IMotionFeatureCase => ({
        name: `social-${name}`,
        performers: FACING_PAIR,
        composition: stood(0.4)
          .play({
            name,
            template,
            params: {
              target: { kind: "person", subject: "b", region: "shoulderLeft" },
            },
          } as never)
          .with(AutoMovieMotionHumanChain.subject("b").play(STAND_4)).node,
        promises: [
          orderedHold("a", name),
          {
            type: "meet",
            a: { type: "region", subject: "a", region: hand },
            b: { type: "region", subject: "b", region: "shoulderLeft" },
            during: held("a", name),
            // A fingertip stroke lands within its site radius and a pad.
            ...(effector === "fingertips" ? { within: SITE_RADIUS + PAD } : {}),
          },
        ],
      }),
    ),
    ...EMBRACES.map(
      ({ name, record, region, hand, also }): IMotionFeatureCase => ({
        name: `social-${name}`,
        performers: FACING_PAIR,
        composition: AutoMovieMotionHumanChain.together(
          (["one", "other"] as const).map((role, index) => ({
            chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b").play(STAND_1),
            playing: {
              name: "touch",
              template: AutoMovieMotionHumanTouch.touch,
              params: record.act(role, {}, { one: "a", other: "b" }).params,
            } as never,
          })),
        ).node,
        promises: [
          orderedHold("a", "touch"),
          {
            type: "meet",
            a: { type: "region", subject: "a", region: hand },
            b: { type: "region", subject: "b", region },
            during: held("a", "touch"),
          },
          ...(also === undefined
            ? []
            : [
                {
                  type: "meet" as const,
                  a: { type: "region" as const, subject: "a", region: also.hand },
                  b: { type: "region" as const, subject: "b", region: also.region },
                  during: held("a", "touch"),
                },
              ]),
        ],
      }),
    ),
    {
      // Without glasses the toast is mimed with fists: both fists meet at one
      // shared second, as a fist bump's do.
      name: "social-toast-mimed",
      performers: ARMS_LENGTH_PAIR,
      composition: AutoMovieMotionHumanChain.together(
        (["host", "guest"] as const).map((role, index) => ({
          chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b").play(STAND_1),
          playing: {
            name: "fistBump",
            template: AutoMovieMotionHumanSocial.fistBump,
            params: AutoMovieMotionHumanSocial.toast().act(
              role,
              {},
              { host: "a", guest: "b" },
            ).params,
          } as never,
        })),
      ).node,
      promises: [
        { type: "order", instants: [meeting("a", "fistBump"), rebound("a", "fistBump")] },
        {
          type: "last",
          from: meeting("a", "fistBump"),
          to: meeting("b", "fistBump"),
          minimum: 0,
          maximum: 0,
        },
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: "fistRight" },
          b: { type: "socket", subject: "b", socket: "fistRight" },
          during: { type: "at", instants: [meeting("a", "fistBump")] },
        },
      ],
    },
    ...MEETINGS.map(
      ({ name, template, side }): IMotionFeatureCase => ({
        name: `social-${name}`,
        performers: ARMS_LENGTH_PAIR,
        composition: AutoMovieMotionHumanChain.together(
          (
            [
              ["a", "b"],
              ["b", "a"],
            ] as const
          ).map(([subject, partner]) => ({
            chain: AutoMovieMotionHumanChain.subject(subject).play(STAND_1),
            playing: { name, template, params: { partner } } as never,
          })),
        ).node,
        promises: [
          { type: "order", instants: [meeting("a", name), rebound("a", name)] },
          {
            type: "last",
            from: meeting("a", name),
            to: meeting("b", name),
            minimum: 0,
            maximum: 0,
          },
          {
            type: "meet",
            a: { type: "socket", subject: "a", socket: `${side}Right` },
            b: { type: "socket", subject: "b", socket: `${side}Right` },
            during: { type: "at", instants: [meeting("a", name)] },
          },
        ],
      }),
    ),
  ];
}

/** A kiss or whisper, and the place on the partner the mouth reaches. */
const KISSES: readonly {
  name: string;
  template: unknown;
  region: AutoMovieHumanoidRegion;
}[] = [
  { name: "whisper", template: AutoMovieMotionHumanSocial.whisper, region: "earLeft" },
  { name: "cheekKiss", template: AutoMovieMotionHumanSocial.cheekKiss, region: "cheekLeft" },
  { name: "foreheadKiss", template: AutoMovieMotionHumanSocial.foreheadKiss, region: "forehead" },
];

/** A palm laid, pressed or flicked on the partner's left shoulder. */
const PALMS: readonly {
  name: string;
  template: unknown;
  hand: "palmRight" | "indexTipRight";
  effector: "palm" | "fingertips";
}[] = [
  { name: "shoulderPat", template: AutoMovieMotionHumanSocial.shoulderPat, hand: "palmRight", effector: "palm" },
  { name: "comfort", template: AutoMovieMotionHumanSocial.comfort, hand: "palmRight", effector: "palm" },
  { name: "firmPress", template: AutoMovieMotionHumanSocial.firmPress, hand: "palmRight", effector: "palm" },
  { name: "flickOff", template: AutoMovieMotionHumanSocial.flickOff, hand: "indexTipRight", effector: "fingertips" },
];

/**
 * Mutual touches: each partner rests the right palm on the other's left
 * shoulder (the shoulder clasp), as the record casts it.
 */
const EMBRACES: readonly {
  name: string;
  record: ReturnType<typeof AutoMovieMotionHumanSocial.shoulderClasp>;
  region: AutoMovieHumanoidRegion;
  hand: "palmRight";
  also?: { region: AutoMovieHumanoidRegion; hand: "palmLeft" };
}[] = [
  {
    name: "shoulderClasp",
    record: AutoMovieMotionHumanSocial.shoulderClasp(),
    region: "shoulderLeft",
    hand: "palmRight",
  },
  {
    // The right palm round the shoulder on the upper back, the left round the
    // waist on the lower back, held together for the stated seconds.
    name: "hug",
    record: AutoMovieMotionHumanSocial.hug(),
    region: "upperBack",
    hand: "palmRight",
    also: { region: "lowerBack", hand: "palmLeft" },
  },
];

/** A meeting of two hands or fists and the part that meets. */
const MEETINGS: readonly {
  name: string;
  template: unknown;
  side: "palm" | "fist";
}[] = [
  { name: "fistBump", template: AutoMovieMotionHumanSocial.fistBump, side: "fist" },
  { name: "pinkyPromise", template: AutoMovieMotionHumanSocial.pinkyPromise, side: "fist" },
  { name: "lowFive", template: AutoMovieMotionHumanSocial.lowFive, side: "palm" },
];

/** An event of a partner's meeting. */
function meeting(subject: string, action: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event: "meet", action };
}

/** The partner's parting from the meeting. */
function rebound(subject: string, action: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event: "rebound", action };
}

/** The `ready` instant to the `relax` instant of an action. */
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
function stood(hold: number): AutoMovieMotionHumanChain {
  return AutoMovieMotionHumanChain.subject("a").play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold },
  });
}

/** The partner who only stands while the first performer acts. */
const STAND_4 = {
  name: "stand",
  template: AutoMovieMotionHumanEveryday.stand,
  params: { hold: 4 },
} as const;

/** The stand each partner of a shared act starts from. */
const STAND_1 = {
  name: "stand",
  template: AutoMovieMotionHumanEveryday.stand,
  params: { hold: 0.3 },
} as const;

/** Two average people 0.45 m apart, face to face. */
const FACING_PAIR: IMotionFeatureCase["performers"] = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.45 }, yaw: 180 },
];

/** Two average people 0.6 m apart, face to face, an arm's length for a bump. */
const ARMS_LENGTH_PAIR: IMotionFeatureCase["performers"] = [
  { subject: "a", body: "m-average" },
  { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
];

/** The radius the site rule lands a fingertip within, in metres. */
const SITE_RADIUS: number = 0.06;

/** The fingertip pad allowed beyond that radius, in metres. */
const PAD: number = 0.01;
