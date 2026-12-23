import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPlay,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import type { AutoMovieMotionHumanTouch } from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import { AutoMovieMotionHumanSocial } from "../../../templates/interaction/social/AutoMovieMotionHumanSocial";
import { actPromises as See } from "../internal/actPromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Timing = Pick<AutoMovieMotionHumanSocial.IPartner, "approach" | "hold" | "withdraw">;

interface ISocialStage {
  kiss?: Timing;
  whisperOffset?: IAutoMovieRigidTransform;
  palm?: Timing & { delay?: number };
  embrace?: Timing & { delay?: number };
  five?: Timing & { width: number };
  bump?: Timing & { width: number };
  toastOfFour?: Timing & { width: number };
  thumbWrestle?: Timing & { width: number; amplitude: number };
  supportWalk?: Timing & Pick<AutoMovieMotionHumanSocial.IWalk, "route" | "sites">;
}

/**
 * One person acts on a partner who stands still, or two partners meet at one
 * shared second: the mouth reaches the ear, the cheek or the forehead, a palm
 * rests, presses or flicks on a shoulder, and two hands or fists meet and part.
 */
export function socialFeatures(stage: ISocialStage = {}): readonly IMotionFeatureCase[] {
  return [
    ...KISSES.map(
      ({ name, region }): IMotionFeatureCase => ({
        name: `social-${name}`,
        location: here(),
        performers: FACING_PAIR,
        get composition() {
          const timing: Timing = stage.kiss ?? DEFAULT_KISS;
          const play = name === "whisper"
            ? AutoMovieMotionHumanSocial.whisper({
                ...timing,
                partner: "b",
                ear: "left",
                offset: stage.whisperOffset ?? DEFAULT_WHISPER_OFFSET,
              })
            : name === "cheekKiss"
              ? AutoMovieMotionHumanSocial.cheekKiss({ ...timing, partner: "b", cheek: "left" })
              : AutoMovieMotionHumanSocial.foreheadKiss({ ...timing, partner: "b" });
          return [
            stood(0.4)
              .play({
                id: name,
                location: here(),
                ...play,
              }),
            AutoMovieMotionHumanChain.subject("b").play(STAND_4),
          ];
        },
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
      ({ name }): IMotionFeatureCase => ({
        name: `social-${name}`,
        location: here(),
        performers: FACING_PAIR,
        get composition() {
          const timing: Timing = stage.palm ?? DEFAULT_PALM;
          const base = {
            ...timing,
            side: "right" as const,
            target: { type: "site" as const, entity: "b", site: "shoulderLeft" },
          };
          return [
            stood(0.4)
              .play({
                id: name,
                location: here(),
                ...AutoMovieMotionHumanSocial[name](base),
              }),
            AutoMovieMotionHumanChain.subject("b").play(STAND_4),
          ];
        },
        promises: [
          orderedHold("a", name),
          {
            type: "meet",
            a: { type: "region", subject: "a", region: "palmRight" },
            b: { type: "region", subject: "b", region: "shoulderLeft" },
            during: held("a", name),
          },
          // The flat hand opens the fingers that hang bent at rest.
          ...(name === "firmPress" ? [{
            type: "bend" as const, subject: "a", bone: "rightMiddleProximal" as const, axis: "flexion" as const,
            during: held("a", name), since: { type: "film" as const, bound: "start" as const },
            maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
          }] : []),
        ],
      }),
    ),
    ...(["shoulderPat", "flickOff"] as const).map((name): IMotionFeatureCase => ({
      name: `social-${name}`,
      location: here(),
      performers: FACING_PAIR,
      get composition() {
        const base = {
          ...(stage.palm ?? DEFAULT_PALM), side: "right" as const,
          target: { type: "site" as const, entity: "b", site: "shoulderLeft" },
        };
        return [
          stood(0.4).play({
            id: "act",
            location: here(),
            ...(name === "shoulderPat"
              ? AutoMovieMotionHumanSocial.shoulderPat({ ...base, count: PATS, away: beside(PAT_AWAY) })
              : AutoMovieMotionHumanSocial.flickOff({ ...base, to: beside(FLICK_OFF) })),
          }),
          AutoMovieMotionHumanChain.subject("b").play(STAND_4),
        ];
      },
      promises: [
        { type: "order", instants: [See.event("ready"), See.event("strokeEnd")] },
        ...(name === "shoulderPat"
          ? See.pats(["a", "palmRight"], ["b", "shoulderLeft"], "ready", "strokeEnd", {
              count: PATS, liftMetres: PAT_AWAY.y,
            })
          // The finger pad starts on the shoulder and is off it, where it was sent, at the turn.
          : [
              See.meets(["a", "indexPadRight"], ["b", "shoulderLeft"], See.at("ready")),
              See.clearance(["a", "indexPadRight"], ["b", "shoulderLeft"],
                See.at(See.between("ready", "strokeEnd", 0.5)), Math.hypot(FLICK_OFF.x, FLICK_OFF.y)),
            ]),
      ],
    })),
    ...EMBRACES.map(
      ({ name, record, region, hand, also }): IMotionFeatureCase => ({
        name: `social-${name}`,
        location: here(),
        performers: FACING_PAIR,
        get composition() {
          const timing: Timing = stage.embrace ?? DEFAULT_EMBRACE;
          return together(
            ["a", "b"], ["touch", "touch"],
            record({
              ...timing,
              first: { performer: "a", action: "touch" }, second: { performer: "b", action: "touch" },
            }),
          );
        },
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
      location: here(),
      performers: ARMS_LENGTH_PAIR,
      get composition() {
        const five: NonNullable<ISocialStage["five"]> = stage.five ?? DEFAULT_FIVE;
        return together(
          ["a", "b"], ["fistBump", "fistBump"],
          AutoMovieMotionHumanSocial.toast({ ...five, participants: hands("a", "b", "fistBump") }),
        );
      },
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
      location: here(),
      performers: ARMS_LENGTH_PAIR,
      get composition() {
        const bump: NonNullable<ISocialStage["bump"]> = stage.bump ?? DEFAULT_BUMP;
        return together(
          ["a", "b"], ["fistBump", "fistBump"],
          AutoMovieMotionHumanSocial.bump({ ...bump, participants: hands("a", "b", "fistBump") }),
        );
      },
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
      // Two pairs, host with guest and third with fourth, bring their fists each to
      // the point between them, all at one second.
      name: "social-toast-of-four-at",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.6 }, yaw: 180 },
        { subject: "c", body: "m-average", at: { x: -0.6, y: 0, z: 0 } },
        { subject: "d", body: "m-average", at: { x: -0.6, y: 0, z: 0.6 }, yaw: 180 },
      ],
      get composition() {
        const spec: NonNullable<ISocialStage["toastOfFour"]> = stage.toastOfFour ?? DEFAULT_TOAST_OF_FOUR;
        const at = (position: IAutoMovieVector3): IAutoMovieMotionFrameTarget =>
          ({ type: "world", transform: { position, rotation: IDENTITY } });
        return together(
          ["a", "b", "c", "d"], ["fistBump", "fistBump", "fistBump", "fistBump"],
          AutoMovieMotionHumanSocial.toastOfFour({
            approach: spec.approach,
            hold: spec.hold,
            withdraw: spec.withdraw,
            first: { participants: hands("a", "b", "fistBump"), width: spec.width, at: at(TOAST_POINTS[0]) },
            second: { participants: hands("c", "d", "fistBump"), width: spec.width, at: at(TOAST_POINTS[1]) },
          }),
        );
      },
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
          (subject, i): IMotionFeaturePromise => ({
            type: "meet",
            a: { type: "socket", subject, socket: "fistRight" },
            b: { type: "world", point: TOAST_POINTS[i < 2 ? 0 : 1] },
            during: { type: "at", instants: [meeting(subject, "fistBump")] },
          }),
        ),
      ],
    },
    // A thumb wrestle holds the handshake's clasp through five pumps at the
    // handshake's 2.43 Hz, about 2.1 s, as the record states.
    ...(["right", "left"] as const).map((side): IMotionFeatureCase => ({
      name: side === "right" ? "social-thumb-wrestle" : "social-thumb-wrestle-left",
      location: here(),
      performers: ARMS_LENGTH_PAIR,
      get composition() {
        const spec: NonNullable<ISocialStage["thumbWrestle"]> = stage.thumbWrestle ?? DEFAULT_THUMB_WRESTLE;
        return together(
          ["a", "b"], ["handshake", "handshake"],
          AutoMovieMotionHumanSocial.thumbWrestle({
            ...spec, side,
            first: { performer: "a", action: "handshake" }, second: { performer: "b", action: "handshake" },
            count: PUMPS, pumpSeconds: PUMPS / 2.43,
          }),
        );
      },
      promises: [
        {
          type: "order",
          instants: [shaking("clasp"), shaking("shakeEnd"), shaking("release")],
        },
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: side === "right" ? "palmRight" : "palmLeft" },
          b: { type: "socket", subject: "b", socket: side === "right" ? "palmRight" : "palmLeft" },
          during: { type: "between", from: shaking("clasp"), to: shaking("release") },
        },
        {
          type: "last",
          from: shaking("clasp"),
          to: shaking("shakeEnd"),
          minimum: PUMPS / 2.43 - AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
          maximum: PUMPS / 2.43 + AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        ...See.strokes(See.socket("a", side === "right" ? "palmRight" : "palmLeft"),
          shaking("clasp"), shaking("shakeEnd"), PUMPS,
          (stage.thumbWrestle ?? DEFAULT_THUMB_WRESTLE).amplitude),
      ],
    })),
    {
      // The helped person walks between a helper on the left and a second on
      // the right, all three facing +Z. Each helper bears one of the helped
      // person's forearms and holds that wrist from the first step to the release.
      name: "social-support-walk",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0.5, y: 0, z: 0 } },
        { subject: "c", body: "m-average", at: { x: -0.5, y: 0, z: 0 } },
      ],
      get composition() {
        const spec: NonNullable<ISocialStage["supportWalk"]> = stage.supportWalk ?? DEFAULT_SUPPORT_WALK;
        return together(
          ["a", "b", "c"], ["supportedWalk", "supportingWalk", "supportingWalk"],
          AutoMovieMotionHumanSocial.supportWalk({
            ...spec,
            helped: { performer: "a", action: "supportedWalk" },
            helper: { performer: "b", action: "supportingWalk" },
            second: { performer: "c", action: "supportingWalk" },
          }),
        );
      },
      promises: [
        { type: "order", instants: [walking("a", "supportedWalk", "walk"), walking("a", "supportedWalk", "release")] },
        ...([["b", "left"], ["c", "right"]] as const).flatMap(([helper, side]) => {
          const during = {
            type: "between" as const,
            from: walking("a", "supportedWalk", "walk"), to: walking("a", "supportedWalk", "release"),
          };
          return [
            { type: "contact" as const, subject: "a", part: `${side}LowerArm` as const, kind: "bear" as const, with: helper, open: true, during },
            { type: "contact" as const, subject: helper, part: `${side}Hand` as const, kind: "grip" as const, with: "a", open: true, during },
            // The other hand of each helper lies on the back.
            {
              type: "contact" as const, subject: helper, part: side === "left" ? "rightHand" as const : "leftHand" as const,
              kind: "bear" as const, with: "a", open: true, during,
            },
          ];
        }),
        {
          type: "travel", point: { type: "joint", subject: "a", bone: "hips" }, measure: "floor", minimum: 0.5,
          from: walking("a", "supportedWalk", "walk"), to: walking("a", "supportedWalk", "release"),
        },
      ],
    },
    ...MEETINGS.map(
      ({ name, template, side }): IMotionFeatureCase => ({
        name: `social-${name}`,
        location: here(),
        performers: ARMS_LENGTH_PAIR,
        get composition() {
          const five: NonNullable<ISocialStage["five"]> = stage.five ?? DEFAULT_FIVE;
          return AutoMovieMotionHumanChain.together(
            hands("a", "b", name).map(({ performer, role }) => ({
              chain: AutoMovieMotionHumanChain.subject(performer).play(STAND_1),
              playing: {
                id: name,
                location: here(),
                ...template({ ...five, participants: hands("a", "b", name), role }),
              },
            })),
          );
        },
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

/** Bind each role in the order supplied by the social action. */
function together(
  cast: readonly string[],
  actions: readonly string[],
  roles: readonly IAutoMovieMotionHumanPlay[],
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.together(roles.map((role, index) => ({
    chain: AutoMovieMotionHumanChain.subject(cast[index]!).play(STAND_1),
    playing: {
      id: actions[index]!,
      location: here(),
      ...role,
    },
  })));
}

/** Both performers offer their right hands at the same occurrence. */
function hands(first: string, second: string, action: string): AutoMovieMotionHumanTouch.IFive["participants"] {
  return [
    { performer: first, action, role: "initiator", side: "right" },
    { performer: second, action, role: "responder", side: "right" },
  ];
}

/** A kiss or whisper, and the place on the partner the mouth reaches. */
const KISSES = [
  { name: "whisper", region: "earLeft" },
  { name: "cheekKiss", region: "cheekLeft" },
  { name: "foreheadKiss", region: "forehead" },
] as const;

/** A palm laid or pressed on the partner's left shoulder. */
const PALMS = [{ name: "comfort" }, { name: "firmPress" }] as const;

/** Mutual touches: each partner rests one palm on the other's opposite shoulder, or both on the back. */
const EMBRACES: readonly {
  name: string;
  record: (duet: AutoMovieMotionHumanSocial.IDuet) =>
    readonly [IAutoMovieMotionHumanPlay, IAutoMovieMotionHumanPlay];
  region: AutoMovieHumanoidRegion;
  hand: "palmLeft" | "palmRight";
  also?: { region: AutoMovieHumanoidRegion; hand: "palmLeft" };
}[] = [
  {
    name: "shoulderClasp",
    record: (duet) => AutoMovieMotionHumanSocial.shoulderClasp({ ...duet, side: "right" }),
    region: "shoulderLeft",
    hand: "palmRight",
  },
  {
    name: "shoulderClasp-left",
    record: (duet) => AutoMovieMotionHumanSocial.shoulderClasp({ ...duet, side: "left" }),
    region: "shoulderRight",
    hand: "palmLeft",
  },
  {
    // The right palm round the shoulder on the upper back, the left round the
    // waist on the lower back, held together for the stated seconds.
    name: "hug",
    record: AutoMovieMotionHumanSocial.hug,
    region: "upperBack",
    hand: "palmRight",
    also: { region: "lowerBack", hand: "palmLeft" },
  },
];

/** A meeting of two hands or fists and the part that meets. */
const MEETINGS = [
  { name: "fistBump", template: AutoMovieMotionHumanSocial.fistBump, side: "fist" },
  { name: "lowFive", template: AutoMovieMotionHumanSocial.lowFive, side: "palm" },
] as const;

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

/** The stand each partner of a shared act starts from. */
const STAND_1 = {
  id: "stand",
  location: here(),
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

/** The world points, metres, between the two of each pair at chest height. */
const TOAST_POINTS = [{ x: 0, y: 1.2, z: 0.3 }, { x: -0.6, y: 1.2, z: 0.3 }] as const;

/** Pumps of a thumb wrestle. */
const PUMPS: number = 5;

/** Pats on a shoulder. */
const PATS: number = 2;

/** Neutral world orientation for the shared toast point. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Synthetic authored kiss and whisper phase timings, seconds. */
const DEFAULT_KISS: Timing = { approach: 0.5, hold: 0.8, withdraw: 0.4 };

/** Synthetic speaking offset in the listener ear frame, metres. */
const DEFAULT_WHISPER_OFFSET: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0.004, z: 0 },
  rotation: IDENTITY,
};

/** Synthetic authored palm contact phase timings and partner reaction delay, seconds. */
const DEFAULT_PALM: NonNullable<ISocialStage["palm"]> = { approach: 0.5, hold: 0.8, withdraw: 0.4, delay: 0.15 };

/** Where a pat lifts to and a flick ends, metres in the frame of the partner's left shoulder. */
const PAT_AWAY: IAutoMovieVector3 = { x: 0, y: 0.08, z: 0 };
const FLICK_OFF: IAutoMovieVector3 = { x: 0.08, y: 0.04, z: 0 };

function beside(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return {
    type: "offset", of: { type: "site", entity: "b", site: "shoulderLeft" },
    transform: { position, rotation: IDENTITY },
  };
}

/** Synthetic authored mutual embrace phase timings and partner reaction delay, seconds. */
const DEFAULT_EMBRACE: NonNullable<ISocialStage["embrace"]> = { approach: 0.5, hold: 0.8, withdraw: 0.4, delay: 0.15 };

/** Synthetic authored hand/fist meeting timing and contact surface width. */
const DEFAULT_FIVE: NonNullable<ISocialStage["five"]> = {
  approach: 0.4,
  hold: 0.2,
  withdraw: 0.3,
  width: 0.08,
};

/** Synthetic authored bump meeting scheduled inside BUMP_WINDOW after STAND_1 (0.3 s). */
const DEFAULT_BUMP: NonNullable<ISocialStage["bump"]> = {
  approach: 1.4,
  hold: 0.3,
  withdraw: 0.4,
  width: 0.08,
};

/** Synthetic authored four-person toast timing and contact surface width. */
const DEFAULT_TOAST_OF_FOUR: NonNullable<ISocialStage["toastOfFour"]> = {
  approach: 0.4,
  hold: 0.2,
  withdraw: 0.3,
  width: 0.08,
};

/** Synthetic authored thumb wrestle timing (hold > 5 / 2.43 s), clasp width and amplitude. */
const DEFAULT_THUMB_WRESTLE: NonNullable<ISocialStage["thumbWrestle"]> = {
  approach: 0.4,
  hold: 2.4,
  withdraw: 0.3,
  width: 0.08,
  amplitude: 0.02,
};

/** Synthetic authored three-person supported walk timing, forward route and cast sites. */
const DEFAULT_SUPPORT_WALK: NonNullable<ISocialStage["supportWalk"]> = {
  approach: 0.5,
  hold: 2,
  withdraw: 0.4,
  route: {
    target: {
      type: "world",
      transform: { position: { x: 0, y: 0, z: 1.2 }, rotation: IDENTITY },
    },
    steps: { lead: "left", length: 0.4, period: 0.5, swing: 0.8, lift: 0.04 },
  },
  sites: {
    helper: { shoulder: "shoulderRight", wrist: "wristLeft", back: "backLeft" },
    second: { shoulder: "shoulderLeft", wrist: "wristRight", back: "backRight" },
  },
};
