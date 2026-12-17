import { AutoMovieCoreQuaternion, AutoMovieCoreTransform } from "@automovie/core";
import type {
  IAutoMovieAffordance,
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
        performers: [
          { subject: "a", body: first },
          { subject: "b", body: second },
        ],
        composition: AutoMovieMotionHumanChain.together(
          (["a", "b"] as const).map((subject) => ({
            chain: AutoMovieMotionHumanChain.subject(subject).play({
              name: "stand",
              template: AutoMovieMotionHumanEveryday.stand,
              params: { hold: 0.4 },
            }),
            playing: {
              name: "handshake" as const,
              params: { partner: subject === "a" ? "b" : "a" },
              template: AutoMovieMotionHumanExchange.handshake,
            },
          })),
        ).node,
        promises: handshaking(),
      }),
    ),
    ...HANDOVER_PAIRS.map(
      ([first, second]): IMotionFeatureCase => ({
        name: `exchange-handover-${first}-${second}`,
        performers: [
          { subject: "a", body: first },
          { subject: "b", body: second },
        ],
        props: [bottle()],
        // The receiver is placed first: its meeting places the giver whole.
        composition: AutoMovieMotionHumanChain.together([
          {
            chain: AutoMovieMotionHumanChain.subject("b").play({
              name: "stand",
              template: AutoMovieMotionHumanEveryday.stand,
              params: { hold: 0.3 },
            }),
            playing: {
              name: "receive",
              params: {
                prop: "bottle",
                partner: "a",
                handle: "high",
                hand: "right",
                giverHand: "right",
              },
              template: AutoMovieMotionHumanExchange.receive,
            },
          },
          {
            chain: AutoMovieMotionHumanChain.subject("a")
              .play({
                name: "stand",
                template: AutoMovieMotionHumanEveryday.stand,
                params: { hold: 0.3 },
              })
              .play({
                name: "pickUp",
                template: AutoMovieMotionHumanHandling.pickUp,
                params: { prop: "bottle", handle: "low", hand: "right" },
              }),
            playing: {
              name: "handOver",
              params: {
                prop: "bottle",
                handle: "high",
                hand: "right",
                receiverHand: "right",
                to: "b",
              },
              template: AutoMovieMotionHumanExchange.handOver,
            },
          },
        ] as const).node,
        promises: handing(),
      }),
    ),
  ];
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
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    points: {},
    shapes: [
      {
        id: "glass",
        material: "glass",
        transform: {
          position: { x: 0, y: 0.095, z: 0 },
          rotation: AutoMovieCoreQuaternion.identity(),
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
    frame: AutoMovieCoreTransform.of(
      { x: 0, y, z: 0 },
      AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(FACING(toward > 0 ? 180 : 0), LAID),
      ),
    ),
    extent: null,
    grip: "power",
    aperture: 0.07,
  };
}

/** The turn about the vertical a handle faces by, degrees to its quaternion. */
const FACING: (degrees: number) => IAutoMovieQuaternion =
  AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });

/** The handle's own lay: a quarter turn about z over one about x. */
const LAID: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
  AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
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

/** The handover pairs: the small woman to the tall man, and two average men. */
const HANDOVER_PAIRS: readonly (readonly [string, string])[] = [
  ["f-small", "m-tall"],
  ["m-average", "m-average"],
];
