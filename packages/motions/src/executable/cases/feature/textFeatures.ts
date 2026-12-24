import { AutoMovieArchetypePhone } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieMotionHumanPlay, IAutoMovieRigidTransform } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanFingerActs } from "../../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { facing, goesTo, region, siteAt, still, touches, UP, workCase } from "./workCase";

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/**
 * A reply typed on a phone: the pad is on each key at its tap and off the glass before the
 * next. The right thumb types while the left hand keeps the phone still or raises it, and two
 * thumbs type by turns on a phone in a holder.
 */
export function textFeatures(): readonly IMotionFeatureCase[] {
  const order = actingOrder("tap1", "tap1Released", "tap1Lifted", "tap2", "tap2Lifted", "tap3", "tap3Lifted");
  const keyed = RIGHT_KEYS.flatMap((key, i) => typed(key, i + 1));
  const reply = {
    taps: [tap(RIGHT_KEYS[0]), tap(RIGHT_KEYS[1]), tap(RIGHT_KEYS[2])], settle: 0.35,
  } as const;
  const held = {
    prop: "phone", screen: "screen",
    wrist: { position: { x: 0.088, y: 0.035, z: 0.063 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as const;
  const before = [AutoMovieMotionHumanHandling.bring({
    width: 0, hold: 0.2, approach: 0.5,
    hands: { left: { prop: "phone", site: "screen", target: { type: "world", transform: SCREEN } } },
  })];
  return [
    workCase({
      name: "finger-text-reply",
      props: [socialActCase.inHand("phone", phone(), "left", "grip")],
      before,
      play: AutoMovieMotionHumanFingerActs.text({ ...reply, held }),
      promises: [
        order, ...keyed,
        touches("left", "phone", true, actingDuring("start", "end")),
        still("phone", "screen", "start", "end"),
      ],
    }),
    workCase({
      name: "finger-text-screen-raised",
      props: [socialActCase.inHand("phone", phone(), "left", "grip")],
      before,
      play: AutoMovieMotionHumanFingerActs.text({
        ...reply,
        held: { ...held, move: { frame: socialActCase.world(0, 0, 0), pose: RAISED } },
      }),
      promises: [
        order, ...keyed,
        touches("left", "phone", true, actingDuring("start", "end")),
        // The phone is on its way through the first two taps and up and nearer by the last.
        goesTo("phone", "screen", "tap1", "tap2", UP, SITE),
        ...([[UP, RAISE.up], [BACK, RAISE.nearer]] as const).map(([along, metres]): IMotionFeaturePromise => ({
          type: "travel", point: siteAt("phone", "screen"), from: actingEvent("start"), to: actingEvent("tap3"),
          along, minimum: metres - SITE, maximum: metres + SITE,
        })),
      ],
    }),
    workCase({
      name: "finger-text-two-thumbs",
      props: [socialActCase.fixture("phone", phone(), ON_STAND)],
      before: [beside()],
      play: AutoMovieMotionHumanFingerActs.text({
        taps: [tap(THUMB_KEYS[0]), tap(THUMB_KEYS[1]), tap(THUMB_KEYS[2])], settle: 0.35,
      }),
      promises: [
        order, ...THUMB_KEYS.flatMap((key, i) => typed(key, i + 1)),
        // The thumb that waits is off the glass while the other one is down.
        ...THUMB_KEYS.map(({ side }, i): IMotionFeaturePromise => ({
          type: "past", point: region(side === "left" ? "thumbPadRight" : "thumbPadLeft"), of: siteAt("phone", "screen"),
          along: BACK, minimum: SITE, during: actingDuring(`tap${i + 1}`, `tap${i + 1}Released`),
        })),
      ],
    }),
  ];
}

/** A key by the thumb that types it and its metres right of and below the middle of the screen. */
interface IKey {
  readonly side: AutoMovieHumanSide;
  readonly x: number;
  readonly z: number;
}

const RIGHT = { x: -1, y: 0, z: 0 } as const;
const DOWN = { x: 0, y: -1, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

/** The size of the phone, metres, as the archetype's row `iphone16` states it. */
const CASE = { height: 0.1476, thickness: 0.0078 } as const;

/** The screen a forearm ahead of the chest, facing it. */
const SCREEN: IAutoMovieRigidTransform = {
  position: { x: 0.04, y: 1.22, z: 0.39 },
  rotation: AutoMovieGeometryMath.quaternionFromBasis(RIGHT, BACK, DOWN),
};

/** Metres the phone goes up and toward the face while it is typed on. */
const RAISE = { up: 0.06, nearer: 0.04 } as const;

/** The phone's own frame once it is raised: under the middle of its screen and half its thickness behind. */
const RAISED: IAutoMovieRigidTransform = socialActCase.at(
  SCREEN.position.x, SCREEN.position.y + RAISE.up - CASE.height / 2, SCREEN.position.z - RAISE.nearer + CASE.thickness / 2, 180,
);

/** A phone in a holder ahead of the chest, facing it. */
const ON_STAND: IAutoMovieRigidTransform = socialActCase.at(0, 1.08, 0.36, 180);

const RIGHT_KEYS = [
  { side: "right", x: 0.016, z: 0.016 }, { side: "right", x: 0.001, z: 0.021 }, { side: "right", x: 0.013, z: 0.031 },
] as const satisfies readonly IKey[];

const THUMB_KEYS = [
  { side: "left", x: -0.016, z: 0.016 }, { side: "right", x: 0.016, z: 0.021 }, { side: "left", x: -0.013, z: 0.031 },
] as const satisfies readonly IKey[];

/** Metres of the lifted pad over the glass. */
const HOVER = 0.012;

function phone(): ReturnType<typeof AutoMovieArchetypePhone.create> {
  return AutoMovieArchetypePhone.create({ location: here(), id: "phone", model: "iphone16" });
}

function tap({ side, x, z }: IKey): AutoMovieMotionHumanFingerActs.IThumbTap {
  const over = (y: number) => ({
    type: "offset", of: { type: "site", entity: "phone", site: "screen" },
    transform: { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }) as const;
  return { side, key: over(0), hover: over(HOVER), approach: 0.28, dwell: 0.09, lift: 0.15 };
}

/** The pad lies on its key through a tap and over it by the asked height once lifted. */
function typed({ side, x, z }: IKey, nth: number): readonly IMotionFeaturePromise[] {
  const down = actingDuring(`tap${nth}`, `tap${nth}Released`);
  const off = { point: region(side === "left" ? "thumbPadLeft" : "thumbPadRight"), of: siteAt("phone", "screen") } as const;
  return [
    // The screen faces the person, its right side is the person's and its keys lie low on it.
    { type: "past", ...off, along: RIGHT, minimum: x - SITE, maximum: x + SITE, during: down },
    { type: "past", ...off, along: DOWN, minimum: z - SITE, maximum: z + SITE, during: down },
    { type: "past", ...off, along: BACK, minimum: -SITE, maximum: SITE, during: down },
    { type: "past", ...off, along: BACK, minimum: HOVER - SITE, maximum: HOVER + SITE, during: actingAt(`tap${nth}Lifted`) },
  ];
}

/** Bring both hands beside the phone in the holder, palms toward it and fingers behind it, and stay there. */
function beside(): IAutoMovieMotionHumanPlay {
  return {
    name: "beside",
    law: {
      type: "human", timing: { type: "input" }, base: AutoMovieMotionHumanBase.entered(),
      parts: [{ type: "inputs", name: "work", over: ["base"] }], policy: { decisive: "beside" },
    },
    binding: {
      timing: { phases: [
        { name: "approach", length: 0.6, event: false, fixed: true }, { name: "beside", length: 0.2, fixed: true },
      ] },
      groups: { work: (["left", "right"] as const).map((side) => {
        const out: 1 | -1 = side === "left" ? 1 : -1;
        return AutoMovieMotionHumanReach.arm<string>({
          side, stages: [{
            type: "goal", start: "beside",
            goal: {
              effector: { type: "hand", side, surface: "wrist" }, align: "frame",
              target: facing(out * 0.055, 1.06, 0.33, { x: -out, y: 0, z: 0 }, { x: 0, y: 0.6, z: 0.8 }),
            },
          }],
        });
      }) },
    },
  };
}
