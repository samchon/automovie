import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanoidRegion } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanExchange } from "../../../templates/interaction/handling/AutoMovieMotionHumanExchange";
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
        location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 23, column: 9 },
        performers: FACING_PAIR,
        composition: [
          stood(0.4)
            .play({
              id: name,
              location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 29, column: 15 },
              ...template({ partner: "b", ...(name === "whisper" ? {} : { region }) }),
            } as never),
          AutoMovieMotionHumanChain.subject("b").play(STAND_4),
        ],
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
        location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 48, column: 9 },
        performers: FACING_PAIR,
        composition: [
          stood(0.4)
            .play({
              id: name,
              location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 54, column: 15 },
              ...template({
                target: { kind: "person", subject: "b", region: "shoulderLeft" },
              }),
            } as never),
          AutoMovieMotionHumanChain.subject("b").play(STAND_4),
        ],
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
        location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 77, column: 9 },
        performers: FACING_PAIR,
        composition: AutoMovieMotionHumanChain.together(
          (["one", "other"] as const).map((role, index) => ({
            chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b").play(STAND_1),
            playing: {
              id: "touch",
              location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 84, column: 15 },
              ...AutoMovieMotionHumanTouch.touch(record.act(role, {}, { one: "a", other: "b" }).params),
            } as never,
          })),
        ),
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
      location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 114, column: 7 },
      performers: ARMS_LENGTH_PAIR,
      composition: AutoMovieMotionHumanChain.together(
        (["host", "guest"] as const).map((role, index) => ({
          chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b").play(STAND_1),
          playing: {
            id: "fistBump",
            location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 121, column: 13 },
            ...AutoMovieMotionHumanSocial.fistBump(AutoMovieMotionHumanSocial.toast().act(
              role,
              {},
              { host: "a", guest: "b" },
            ).params),
          } as never,
        })),
      ),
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
    {
      // The bump's window: the fists meet no earlier than it opens and part by
      // the time it closes.
      name: "social-bump-window",
      location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 151, column: 7 },
      performers: ARMS_LENGTH_PAIR,
      composition: AutoMovieMotionHumanChain.together(
        (["one", "other"] as const).map((role, index) => ({
          chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b").play(STAND_1),
          playing: {
            id: "fistBump",
            location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 158, column: 13 },
            ...AutoMovieMotionHumanSocial.fistBump(AutoMovieMotionHumanSocial.bump().act(
              role,
              { window: BUMP_WINDOW },
              { one: "a", other: "b" },
            ).params),
          } as never,
        })),
      ),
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
        {
          type: "last",
          from: { type: "film", bound: "start" },
          to: meeting("a", "fistBump"),
          minimum: BUMP_WINDOW.start,
        },
        {
          type: "last",
          from: { type: "film", bound: "start" },
          to: rebound("a", "fistBump"),
          maximum: BUMP_WINDOW.end,
        },
      ],
    },
    {
      // Two pairs, host with guest and third with fourth, bring their fists to
      // one world point at one second.
      name: "social-toast-of-four-at",
      location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 200, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
        { subject: "c", body: "m-average", at: { x: -0.6, y: 0, z: 0 } },
        { subject: "d", body: "m-average", at: { x: -0.6, y: 0, z: 0.6 }, yaw: 180 },
      ],
      composition: AutoMovieMotionHumanChain.together(
        (
          [
            ["host", "a"],
            ["guest", "b"],
            ["third", "c"],
            ["fourth", "d"],
          ] as const
        ).map(([role, subject]) => ({
          chain: AutoMovieMotionHumanChain.subject(subject).play(STAND_1),
          playing: {
            id: "fistBump",
            location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 219, column: 13 },
            ...AutoMovieMotionHumanSocial.fistBump(AutoMovieMotionHumanSocial.toastOfFour().act(
              role,
              { at: TOAST_POINT },
              { host: "a", guest: "b", third: "c", fourth: "d" },
            ).params),
          } as never,
        })),
      ),
      promises: [
        ...(["b", "c", "d"] as const).map(
          (subject): IMotionFeaturePromise => ({
            type: "last",
            from: meeting("a", "fistBump"),
            to: meeting(subject, "fistBump"),
            minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
            maximum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          }),
        ),
        ...(["a", "b", "c", "d"] as const).map(
          (subject): IMotionFeaturePromise => ({
            type: "meet",
            a: { type: "socket", subject, socket: "fistRight" },
            b: { type: "world", point: TOAST_POINT },
            during: { type: "at", instants: [meeting(subject, "fistBump")] },
          }),
        ),
      ],
    },
    {
      // A thumb wrestle holds the handshake's clasp through five pumps at the
      // handshake's 2.43 Hz, about 2.1 s, as the record states.
      name: "social-thumb-wrestle",
      location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 252, column: 7 },
      performers: ARMS_LENGTH_PAIR,
      composition: AutoMovieMotionHumanChain.together(
        (["one", "other"] as const).map((role, index) => ({
          chain: AutoMovieMotionHumanChain.subject(index === 0 ? "a" : "b").play(STAND_1),
          playing: {
            id: "handshake",
            location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 259, column: 13 },
            ...AutoMovieMotionHumanExchange.handshake(AutoMovieMotionHumanSocial.thumbWrestle().act(
              role,
              {},
              { one: "a", other: "b" },
            ).params),
          } as never,
        })),
      ),
      promises: [
        {
          type: "order",
          instants: [shaking("clasp"), shaking("shakeEnd"), shaking("release")],
        },
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: "palmRight" },
          b: { type: "socket", subject: "b", socket: "palmRight" },
          during: { type: "between", from: shaking("clasp"), to: shaking("release") },
        },
        {
          type: "last",
          from: shaking("clasp"),
          to: shaking("shakeEnd"),
          minimum: 2,
        },
      ],
    },
    {
      // The helped person walks between a helper on the left and a second on
      // the right, all three facing +Z: each drapes or takes hold before the
      // walk starts.
      name: "social-support-walk",
      location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 292, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0.5, y: 0, z: 0 } },
        { subject: "c", body: "m-average", at: { x: -0.5, y: 0, z: 0 } },
      ],
      composition: AutoMovieMotionHumanChain.together(
        (
          [
            ["helped", "a", AutoMovieMotionHumanSocial.supportedWalk],
            ["helper", "b", AutoMovieMotionHumanSocial.supportingWalk],
            ["second", "c", AutoMovieMotionHumanSocial.supportingWalk],
          ] as const
        ).map(([role, subject, template]) => {
          const act = AutoMovieMotionHumanSocial.supportWalk().act(
            role,
            {},
            { helped: "a", helper: "b", second: "c" },
          );
          return {
            chain: AutoMovieMotionHumanChain.subject(subject).play(STAND_1),
            playing: { name: act.name, template, params: act.params } as never,
          };
        }),
      ),
      promises: [
        { type: "order", instants: [walking("a", "supportedWalk", "drape"), walking("a", "supportedWalk", "walk")] },
        { type: "order", instants: [walking("b", "supportingWalk", "drape"), walking("b", "supportingWalk", "walk")] },
        { type: "order", instants: [walking("c", "supportingWalk", "drape"), walking("c", "supportingWalk", "walk")] },
      ],
    },
    ...MEETINGS.map(
      ({ name, template, side }): IMotionFeatureCase => ({
        name: `social-${name}`,
        location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 326, column: 9 },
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
        ),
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

/** An event of a performer's part in a supported walk. */
function walking(
  subject: string,
  action: string,
  event: string,
): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action };
}

/** An event of the first partner's handshake. */
function shaking(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "handshake" };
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
function stood(hold: number): AutoMovieMotionHumanChainCore {
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "stand",
    location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 471, column: 5 },
    ...AutoMovieMotionHumanEveryday.stand({ hold }),
  });
}

/** The partner who only stands while the first performer acts. */
const STAND_4 = {
  id: "stand",
  location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 479, column: 3 },
  ...AutoMovieMotionHumanEveryday.stand({ hold: 4 }),
} as const;

/** The stand each partner of a shared act starts from. */
const STAND_1 = {
  id: "stand",
  location: { file: "packages/motions/src/executable/cases/feature/socialFeatures.ts", line: 486, column: 3 },
  ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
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

/** Film seconds the bump's fists meet no earlier than and part by. */
const BUMP_WINDOW = { start: 1.5, end: 3 } as const;

/** The world point, metres, between the two pairs at chest height. */
const TOAST_POINT = { x: -0.3, y: 1.2, z: 0.3 } as const;

/** The radius the site rule lands a fingertip within, in metres. */
const SITE_RADIUS: number = 0.06;

/** The fingertip pad allowed beyond that radius, in metres. */
const PAD: number = 0.01;
