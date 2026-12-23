import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidSocket,
  IAutoMovieAffordance,
  IAutoMovieBody,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionPerformance,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanExchange } from "../../../templates/interaction/handling/AutoMovieMotionHumanExchange";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { actPromises as See } from "../internal/actPromises";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IExchangeStage {
  bottle?: IAutoMovieBody;
  lift?: number;
  handoverMeeting?: IAutoMovieMotionHumanMeeting.IShared;
  handshake?: {
    meeting: IAutoMovieMotionHumanMeeting.IShared;
    hold: number;
    count: number;
    cycleSeconds: number;
    amplitude: number;
  };
}

/**
 * Two people hand over a bottle and shake hands. The handshake partners
 * face one another across the original greeting plane at z = 0.42 m.
 * Their measured arms determine where the palms meet between them.
 */
export function exchangeFeatures(stage: IExchangeStage = {}): readonly IMotionFeatureCase[] {
  const bottleProp = () => bottle(stage.bottle ?? DEFAULT_BOTTLE_BODY);
  const handshakeStage = (hand: AutoMovieHumanSide = "right") => stage.handshake ?? handshakeDefaults(hand);
  return [
    ...HANDSHAKE_PAIRS.map(
      ([first, second]): IMotionFeatureCase => ({
        name: `exchange-handshake-${first}-${second}`,
        location: here(),
        performers: [
          { subject: "a", body: first },
          { subject: "b", body: second, at: { x: 0, y: 0, z: 0.84 }, yaw: 180 },
        ],
        get composition() { return shaking(handshakeStage(), "right", "right"); },
        promises: [...handshaking(), ...pumping(handshakeStage())],
      }),
    ),
    {
      name: "exchange-handshake-three-pumps",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.84 }, yaw: 180 },
      ],
      get composition() { return shaking({ ...handshakeStage(), count: 3 }, "right", "right"); },
      promises: pumping({ ...handshakeStage(), count: 3 }),
    },
    {
      // One slow shake that goes down first.
      name: "exchange-handshake-one-pump-down",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.84 }, yaw: 180 },
      ],
      get composition() { return shaking({ ...handshakeStage(), ...ONE_DOWN }, "right", "right"); },
      promises: pumping({ ...handshakeStage(), ...ONE_DOWN }),
    },
    {
      name: "exchange-handshake-left-handed",
      location: here(),
      performers: [
        { subject: "a", body: "m-average", dominance: { hand: "left" } },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.84 }, yaw: 180 },
      ],
      get composition() { return shaking(handshakeStage("left"), "left", "left"); },
      promises: [
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: "palmLeft" },
          b: { type: "socket", subject: "b", socket: "palmLeft" },
          during: { type: "between", from: shake("clasp"), to: shake("release") },
        },
        ...pumping(handshakeStage("left"), "left"),
      ],
    },
    {
      name: "exchange-handshake-offer-refused",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.84 }, yaw: 180 },
      ],
      get composition() { return offeringShake(handshakeStage().hold); },
      promises: offering(),
    },
    {
      name: "exchange-handshake-no-pump",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 0.84 }, yaw: 180 },
      ],
      get composition() { return shaking({ ...handshakeStage(), count: 0 }, "right", "right"); },
      promises: [{ type: "refuse", axis: "count", value: 0 }],
    },
    ...HANDOVER_PAIRS.map(
      ([first, second]): IMotionFeatureCase => ({
        name: `exchange-handover-${first}-${second}`,
        location: here(),
        performers: [
          { subject: "a", body: first },
          { subject: "b", body: second },
        ],
        get props() { return [bottleProp()]; },
        get composition() { return handingOver("transfer", stage); },
        promises: handing(),
      }),
    ),
    {
      // The giver bows over the offer.
      name: "exchange-handover-bowed",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average" },
      ],
      get props() { return [bottleProp()]; },
      get composition() {
        return handingOver("transfer", stage, { giver: [AutoMovieMotionHumanTrunk.lean({
          share: "hips", angle: BOWED, toward: { type: "heading", azimuth: 0 }, start: "start", end: "end",
          rise: { start: "start", end: "contact" }, fall: { start: "release", end: "end" },
        })] });
      },
      promises: [
        ...handing(),
        {
          type: "aim", subject: "a", bone: "chest", at: { type: "world", point: { x: 0, y: 1_000_000, z: 0 } },
          during: { type: "at", instants: [offered()] },
          minimum: 90 + BOWED - AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
          maximum: 90 + BOWED + AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
        },
      ],
    },
    {
      name: "exchange-handover-withdrawn",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average" },
      ],
      get props() { return [bottleProp()]; },
      get composition() { return handingOver("withdraw", stage); },
      promises: kept({ type: "event", subject: "b", event: "stopped", action: "receive" }),
    },
    {
      name: "exchange-handover-declined",
      location: here(),
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average" },
      ],
      get props() { return [bottleProp()]; },
      get composition() { return handingOver("decline", stage); },
      promises: [
        ...kept(offered()),
        // A decline keeps the receiver's entry pose.
        still("b", "gripRight", offered(), { type: "film", bound: "end" }),
      ],
    },
  ];
}

/** Both partners stand, then shake with the authored shared meeting and pump parameters. */
function shaking(
  spec: NonNullable<IExchangeStage["handshake"]>,
  firstHand: AutoMovieHumanSide,
  secondHand: AutoMovieHumanSide,
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.together(
    (["a", "b"] as const).map((subject) => ({
      chain: AutoMovieMotionHumanChain.subject(subject).play({
        id: "stand",
        location: here(),
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.4 }),
      }),
      playing: {
        id: "handshake",
        location: here(),
        ...AutoMovieMotionHumanExchange.handshake({
          ...spec,
          subject,
          partner: subject === "a" ? "b" : "a",
          hand: subject === "a" ? firstHand : secondHand,
          outcome: "shake",
          role: subject === "a" ? "initiator" : "responder",
          approach: 0.45,
          release: 0.45,
        }),
      },
    })),
  );
}

/** Initiator offers a handshake and responder refuses. */
function offeringShake(hold: number): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.together(
    (["a", "b"] as const).map((subject) => ({
      chain: AutoMovieMotionHumanChain.subject(subject).play({
        id: "stand",
        location: here(),
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.4 }),
      }),
      playing: {
        id: "handshake",
        location: here(),
        ...AutoMovieMotionHumanExchange.handshake({
          subject,
          partner: subject === "a" ? "b" : "a",
          hand: "right",
          hold,
          outcome: subject === "a" ? "offer" : "refuse",
          approach: 0.45,
          release: 0.45,
        }),
      },
    })),
  );
}

/**
 * The giver picks the bottle up by its low handle and offers it by the high
 * one, and both play the same outcome. The receiver is placed first: its
 * meeting places the giver whole.
 */
function handingOver(
  outcome: IAutoMovieMotionHumanHandover.Outcome,
  stage: IExchangeStage,
  body?: AutoMovieMotionHumanExchange.IHandover["body"],
): IMotionFeatureCase["composition"] {
  const lift = stage.lift ?? DEFAULT_LIFT;
  const handover: AutoMovieMotionHumanExchange.IHandover = {
    giver: "a", receiver: "b", giverAction: "handOver", receiverAction: "receive",
    giverHand: "right", receiverHand: "right", prop: "bottle", handle: "high", outcome,
    meeting: stage.handoverMeeting ?? DEFAULT_HANDOVER_MEETING,
    approach: 0.45,
    release: 0.45,
    ...(body === undefined ? {} : { body }),
  };
  return AutoMovieMotionHumanChain.together([
    {
      chain: AutoMovieMotionHumanChain.subject("b").play({
        id: "stand",
        location: here(),
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      }),
      playing: {
        id: "receive",
        location: here(),
        ...AutoMovieMotionHumanExchange.receive(handover),
      },
    },
    {
      chain: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: here(),
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "pickUp",
          location: here(),
          ...AutoMovieMotionHumanHandling.pickUp({
            prop: "bottle",
            handle: "low",
            hand: "right",
            lift,
            reach: 0.35,
            gripClosed: 0.12,
            liftOff: 0.25,
            lifted: 0.25,
          }),
        }),
      playing: {
        id: "handOver",
        location: here(),
        ...AutoMovieMotionHumanExchange.handOver(handover),
      },
    },
  ] as const);
}

/**
 * The joined hands go up by the stated metres and come back once for each count, down where
 * the metres are negative, each cycle in its stated seconds. Hands that stay still fail, and
 * so do hands that pump lower, or once more or once less.
 */
function pumping(
  { count, amplitude, cycleSeconds }: NonNullable<IExchangeStage["handshake"]>, side: AutoMovieHumanSide = "right",
): readonly IMotionFeaturePromise[] {
  const palm = side === "left" ? "palmLeft" : "palmRight";
  return [
    ...(["a", "b"] as const).flatMap((subject) =>
      See.strokes(See.socket(subject, palm), shake("clasp"), shake("shakeEnd"), count, amplitude)),
    {
      type: "order",
      instants: [shake("clasp"), shake("shakeEnd"), shake("release")],
    },
    {
      type: "last",
      from: shake("clasp"),
      to: shake("shakeEnd"),
      minimum: count * cycleSeconds - Math.sqrt(Number.EPSILON),
      maximum: count * cycleSeconds + Math.sqrt(Number.EPSILON),
    },
  ];
}

/**
 * The offered palm waits unclasped and goes back to where it started, while
 * the partner who refuses keeps the entry pose.
 */
function offering(): readonly IMotionFeaturePromise[] {
  const start: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
  const end: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
  return [
    { type: "order", instants: [shake("ready"), shake("relax")] },
    {
      type: "contact",
      subject: "a",
      part: "rightHand",
      kind: "grip",
      open: false,
      during: { type: "between", from: start, to: end },
    },
    {
      type: "travel",
      point: { type: "socket", subject: "a", socket: "palmRight" },
      from: start,
      to: end,
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    },
    still("b", "palmRight", start, end),
  ];
}

/**
 * A kept offer: the giver's hand holds the bottle from the offer to the end of
 * the film, and the receiver's hand never grips it.
 */
function kept(
  answered: IMotionFeatureCase.Instant,
): readonly IMotionFeaturePromise[] {
  const end: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
  return [
    {
      type: "order",
      instants: [offered(), answered, {
        type: "event",
        subject: "a",
        event: "offerEnd",
        action: "handOver",
      }],
    },
    {
      type: "contact",
      subject: "a",
      part: "rightHand",
      kind: "grip",
      with: "bottle",
      open: true,
      during: { type: "between", from: offered(), to: end },
    },
    {
      type: "contact",
      subject: "b",
      part: "rightHand",
      kind: "grip",
      with: "bottle",
      open: false,
      during: { type: "between", from: { type: "film", bound: "start" }, to: end },
    },
  ];
}

/** A person's contact place does not move between two instants. */
function still(
  subject: string,
  socket: AutoMovieHumanoidSocket,
  from: IMotionFeatureCase.Instant,
  to: IMotionFeatureCase.Instant,
): IMotionFeaturePromise {
  return {
    type: "travel",
    point: { type: "socket", subject, socket },
    from,
    to,
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  };
}

/** The giver's offer, held out at the meeting. */
function offered(): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event: "offered", action: "handOver" };
}

/**
 * The palms meet from the clasp to the release, and the partners stand in each
 * other's personal zone and shake with the upper arms low.
 */
function handshaking(): readonly IMotionFeaturePromise[] {
  const clasp: IMotionFeatureCase.Instant = shake("clasp");
  const release: IMotionFeatureCase.Instant = shake("release");
  const shakingSpan: IMotionFeatureCase.Span = {
    type: "between",
    from: clasp,
    to: release,
  };
  return [
    { type: "order", instants: [clasp, release] },
    // Two pumps fit the greeting, so the hands stay joined its 1.5 to 2.5 s.
    { type: "last", from: clasp, to: release, minimum: 1.5, maximum: 2.5 },
    {
      type: "meet",
      a: { type: "socket", subject: "a", socket: "palmRight" },
      b: { type: "socket", subject: "b", socket: "palmRight" },
      during: shakingSpan,
    },
    // Hall 1966: the personal zone of conversation, chest to chest.
    {
      type: "apart",
      a: { type: "region", subject: "a", region: "sternum" },
      b: { type: "region", subject: "b", region: "sternum" },
      during: { type: "at", instants: [clasp] },
      on: "floor",
      minimum: 0.46,
      maximum: 1.2,
    },
    // McAtamney and Corlett 1993, RULA: the upper-arm band of an arm offered
    // forward with the elbow low ends at 45 degrees.
    ...(["a", "b"] as const).flatMap(
      (subject): IMotionFeaturePromise[] => [
        {
          type: "bend",
          subject,
          bone: "rightUpperArm",
          axis: "flexion",
          during: shakingSpan,
          minimum: -45,
          maximum: 45,
        },
        {
          type: "bend",
          subject,
          bone: "rightUpperArm",
          axis: "abduction",
          during: shakingSpan,
          maximum: 45,
        },
      ],
    ),
  ];
}

/**
 * The giver lets go only after the receiver's grip closes, both hold the bottle
 * between the two, the receiver alone holds it after, and the giver's emptied
 * arm hangs by its end.
 */
function handing(): readonly IMotionFeaturePromise[] {
  const closed: IMotionFeatureCase.Instant = {
    type: "event",
    subject: "b",
    event: "gripClosed",
    action: "receive",
  };
  const release: IMotionFeatureCase.Instant = {
    type: "event",
    subject: "a",
    event: "release",
    action: "handOver",
  };
  const end: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
  const grip = (
    subject: string,
    open: boolean,
    during: IMotionFeatureCase.Span,
  ): IMotionFeaturePromise => ({
    type: "contact",
    subject,
    part: "rightHand",
    kind: "grip",
    with: "bottle",
    open,
    during,
  });
  return [
    { type: "order", instants: [closed, release] },
    grip("b", true, { type: "between", from: closed, to: end }),
    grip("a", true, { type: "between", from: closed, to: release }),
    grip("a", false, { type: "at", instants: [end] }),
    // The bottle stays in the receiver's hand after the release.
    {
      type: "meet",
      a: { type: "site", prop: "bottle", site: "high" },
      b: { type: "socket", subject: "b", socket: "gripRight" },
      during: { type: "between", from: release, to: end },
      within: 0.001,
    },
    {
      type: "apart",
      a: { type: "joint", subject: "a", bone: "rightHand" },
      b: { type: "joint", subject: "a", bone: "rightUpperArm" },
      during: { type: "at", instants: [end] },
      on: "floor",
      maximum: 0.12,
    },
  ];
}

/** An event of the handshake the first partner plays. */
function shake(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "handshake" };
}

/**
 * A glass bottle with two power-grip handles, a low one to take it by and a
 * high one to hand it over by, standing on the giver's side at a hand's height.
 */
function bottle(body: IAutoMovieBody): IAutoMovieMotionPerformance.IProp {
  return rigidCaptureProp(
    {
      id: "bottle",
      location: here(),
      frame: {
        position: { x: 0, y: 0.9, z: 0.3 },
        rotation: IDENTITY,
      },
      points: {},
    },
    "bottle",
    body,
    [
      {
        id: "glass",
        material: "glass",
        transform: {
          position: { x: 0, y: 0.095, z: 0 },
          rotation: IDENTITY,
        },
        kind: "capsule",
        radius: 0.035,
        halfLength: 0.06,
      },
    ],
    [handle("low", 0.06, -1), handle("high", 0.15, 1)],
  );
}

/** A power-grip handle at a height of the bottle, facing one way along z. */
function handle(id: string, y: number, toward: number): IAutoMovieAffordance {
  return {
    id,
    kind: "handle",
    frame: {
      translation: { x: 0, y, z: 0 },
      rotation: toward > 0 ? FACE_FORWARD : FACE_BACK,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
    grip: "power",
    aperture: 0.07,
  };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/** +Y along -Z, +X along +Y (qz(90) * qx(-90)). */
const FACE_BACK: IAutoMovieQuaternion = { x: -0.5, y: -0.5, z: 0.5, w: 0.5 };
/** +Y along +Z, +X along +Y (qy(180) * FACE_BACK). */
const FACE_FORWARD: IAutoMovieQuaternion = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };

/**
 * The handshake pairs, first and second, by `CAPTURE_BODIES` name. They
 * span the sweep's stature, girth and arm-length extremes.
 */
const HANDSHAKE_PAIRS: readonly (readonly [string, string])[] = [
  ["m-tall", "f-small"],
  ["m-average", "m-average"],
  ["f-small", "f-small"],
  ["m-large", "f-small"],
  ["m-long-armed", "m-short-armed"],
  ["m-broad", "m-narrow"],
];

/**
 * The pump rate of a greeting handshake, hertz (Tagne et al. 2016), as
 * `AutoMovieMotionHumanExchange.handshake` documents it.
 */
const PUMP_HERTZ: number = 2.43;

/** A single slow shake, down first. */
const ONE_DOWN = { count: 1, cycleSeconds: 0.7, amplitude: -0.08 } as const;

/** Degrees the giver leans over the offer. */
const BOWED = 15;

/** The handover pairs: the small woman to the tall man, and two average men. */
const HANDOVER_PAIRS: readonly (readonly [string, string])[] = [
  ["f-small", "m-tall"],
  ["m-average", "m-average"],
];

const DEFAULT_BOTTLE_BODY: IAutoMovieBody = {
  mass: 0.42,
  centerOfMass: { x: 0, y: 0.095, z: 0 },
};

const DEFAULT_LIFT: number = 0.08;

const HANDOVER_SHARE: IAutoMovieMotionHumanMeeting.IShareOrdinary = {
  kind: "handover",
  prop: "bottle",
  roles: [
    { name: "giver", subject: "a", side: "right" },
    { name: "receiver", subject: "b", side: "right" },
  ],
  at: {
    type: "world",
    transform: { position: { x: 0, y: 1.05, z: 0.42 }, rotation: IDENTITY },
  },
};

const DEFAULT_HANDOVER_MEETING: IAutoMovieMotionHumanMeeting.IShared = {
  frames: {
    giver: { type: "meeting", meeting: HANDOVER_SHARE, role: "giver" },
    receiver: { type: "meeting", meeting: HANDOVER_SHARE, role: "receiver" },
  },
  width: 0.07,
  dwell: 0.35,
};

function handshakeDefaults(hand: AutoMovieHumanSide): NonNullable<IExchangeStage["handshake"]> {
  const meeting: IAutoMovieMotionHumanMeeting.IShareOrdinary = {
    kind: "handshake",
    roles: [
      { name: "initiator", subject: "a", side: hand },
      { name: "responder", subject: "b", side: hand },
    ],
    placement: { height: "waist", facing: "medial" },
  };
  return {
    meeting: {
      frames: {
        initiator: { type: "meeting", meeting, role: "initiator" },
        responder: { type: "meeting", meeting, role: "responder" },
      },
      width: 0.085,
      dwell: 0.25,
      amplitude: 0.06,
    },
    hold: 1.8,
    count: 2,
    cycleSeconds: 1 / PUMP_HERTZ,
    amplitude: 0.06,
  };
}
