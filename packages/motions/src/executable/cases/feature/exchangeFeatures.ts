import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanoidSocket,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanHandover,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanExchange } from "../../../templates/interaction/handling/AutoMovieMotionHumanExchange";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Two people hand over a bottle and shake hands. The partners are given no
 * place: where they stand follows from both bodies, and the meeting the actions
 * declare places them.
 */
export function exchangeFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...HANDSHAKE_PAIRS.map(
      ([first, second]): IMotionFeatureCase => ({
        name: `exchange-handshake-${first}-${second}`,
        location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 27, column: 9 },
        performers: [
          { subject: "a", body: first },
          { subject: "b", body: second },
        ],
        composition: shaking({}, {}),
        promises: handshaking(),
      }),
    ),
    {
      name: "exchange-handshake-three-pumps",
      location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 38, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average" },
      ],
      composition: shaking({ count: 3 }, { count: 3 }),
      promises: pumping(3),
    },
    {
      name: "exchange-handshake-left-handed",
      location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 48, column: 7 },
      performers: [
        { subject: "a", body: "m-average", dominance: { hand: "left" } },
        { subject: "b", body: "m-average" },
      ],
      composition: shaking({}, {}),
      promises: [
        {
          type: "meet",
          a: { type: "socket", subject: "a", socket: "palmLeft" },
          b: { type: "socket", subject: "b", socket: "palmLeft" },
          during: { type: "between", from: shake("clasp"), to: shake("release") },
        },
      ],
    },
    {
      name: "exchange-handshake-offer-refused",
      location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 65, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average" },
      ],
      composition: shaking({ outcome: "offer" }, { outcome: "refuse" }),
      promises: offering(),
    },
    {
      name: "exchange-handshake-no-pump",
      location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 75, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average" },
      ],
      composition: shaking({ count: 0 }, { count: 0 }),
      promises: [{ type: "refuse", axis: "count", value: 0 }],
    },
    ...HANDOVER_PAIRS.map(
      ([first, second]): IMotionFeatureCase => ({
        name: `exchange-handover-${first}-${second}`,
        location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 86, column: 9 },
        performers: [
          { subject: "a", body: first },
          { subject: "b", body: second },
        ],
        props: [bottle()],
        composition: handingOver("transfer"),
        promises: handing(),
      }),
    ),
    {
      name: "exchange-handover-withdrawn",
      location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 98, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average" },
      ],
      props: [bottle()],
      composition: handingOver("withdraw"),
      promises: kept({ type: "event", subject: "b", event: "stopped", action: "receive" }),
    },
    {
      name: "exchange-handover-declined",
      location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 109, column: 7 },
      performers: [
        { subject: "a", body: "m-average" },
        { subject: "b", body: "m-average" },
      ],
      props: [bottle()],
      composition: handingOver("decline"),
      promises: [
        ...kept(offered()),
        // A decline keeps the receiver's entry pose.
        still("b", "gripRight", offered(), { type: "film", bound: "end" }),
      ],
    },
  ];
}

/** Both partners stand, then shake with these parts of the pair's outcome. */
function shaking(
  first: Omit<AutoMovieMotionHumanExchange.IHandshakeParams, "partner">,
  second: Omit<AutoMovieMotionHumanExchange.IHandshakeParams, "partner">,
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.together(
    (["a", "b"] as const).map((subject) => ({
      chain: AutoMovieMotionHumanChain.subject(subject).play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 134, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.4 }),
      }),
      playing: {
        id: "handshake",
        location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 139, column: 9 },
        ...AutoMovieMotionHumanExchange.handshake({
          subject,
          ...(subject === "a" ? { partner: "b", ...first } : { partner: "a", ...second }),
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
): IMotionFeatureCase["composition"] {
  const handover: AutoMovieMotionHumanExchange.IHandover = {
    giver: "a", receiver: "b", giverAction: "handOver", receiverAction: "receive",
    giverHand: "right", receiverHand: "right", prop: "bottle", handle: "high", outcome,
  };
  return AutoMovieMotionHumanChain.together([
    {
      chain: AutoMovieMotionHumanChain.subject("b").play({
        id: "stand",
        location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 165, column: 9 },
        ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
      }),
      playing: {
        id: "receive",
        location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 170, column: 9 },
        ...AutoMovieMotionHumanExchange.receive(handover),
      },
    },
    {
      chain: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 178, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "pickUp",
          location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 183, column: 11 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "bottle", handle: "low", hand: "right" }),
        }),
      playing: {
        id: "handOver",
        location: { file: "packages/motions/src/executable/cases/feature/exchangeFeatures.ts", line: 188, column: 9 },
        ...AutoMovieMotionHumanExchange.handOver(handover),
      },
    },
  ] as const);
}

/**
 * The joined hands pump `count` whole cycles at the greeting's 2.43 Hz
 * (Tagne et al. 2016) from the clasp to `shakeEnd`: within half a cycle of
 * `count`, so one more or one fewer cycle fails.
 */
function pumping(count: number): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "order",
      instants: [shake("clasp"), shake("shakeEnd"), shake("release")],
    },
    {
      type: "last",
      from: shake("clasp"),
      to: shake("shakeEnd"),
      minimum: (count - 0.5) / PUMP_HERTZ,
      maximum: (count + 0.5) / PUMP_HERTZ,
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
  const shaking: IMotionFeatureCase.Span = {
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
      during: shaking,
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
          during: shaking,
          minimum: -45,
          maximum: 45,
        },
        {
          type: "bend",
          subject,
          bone: "rightUpperArm",
          axis: "abduction",
          during: shaking,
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
function bottle(): IAutoMovieMotionHumanProp {
  return {
    subject: "bottle",
    frame: {
      position: { x: 0, y: 0.9, z: 0.3 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
    points: {},
    shapes: [
      {
        id: "glass",
        material: "glass",
        transform: {
          position: { x: 0, y: 0.095, z: 0 },
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
        kind: "capsule",
        radius: 0.035,
        halfLength: 0.06,
      },
    ],
    affordances: [handle("low", 0.06, -1), handle("high", 0.15, 1)],
  };
}

/** A power-grip handle at a height of the bottle, facing one way along z. */
function handle(id: string, y: number, toward: number): IAutoMovieAffordance {
  return {
    id,
    kind: "handle",
    frame: AutoMovieGeometryTransform.of(
      { x: 0, y, z: 0 },
      AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(FACING(toward > 0 ? 180 : 0), LAID),
      ),
    ),
    extent: null,
    grip: "power",
    aperture: 0.07,
  };
}

/** The turn about the vertical a handle faces by, degrees to its quaternion. */
const FACING: (degrees: number) => IAutoMovieQuaternion =
  AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/** The handle's own lay: a quarter turn about z over one about x. */
const LAID: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
  AutoMovieGeometryQuaternion.multiply(
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  ),
);

/**
 * The handshake pairs, first and second, by `MotionBodies.SWEEP` name. They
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

/** The handover pairs: the small woman to the tall man, and two average men. */
const HANDOVER_PAIRS: readonly (readonly [string, string])[] = [
  ["f-small", "m-tall"],
  ["m-average", "m-average"],
];
