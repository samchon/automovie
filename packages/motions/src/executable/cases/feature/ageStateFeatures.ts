import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanAgeState as Age } from "../../../templates/everyday/tasks/AutoMovieMotionHumanAgeState";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanSeatedTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingAt, actingDuring, actingEvent, actingMoves, actingOrder, actingPast, actingRises,
} from "./actingCase";

const { at, fixture, siteOf, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/ageStateFeatures.ts", line: 21, column: 7,
};

const SIDES = ["left", "right"] as const;

/** Every movement of an age shows what sets it apart: the hands that bear, the foot that hops, the wide step. */
export function ageStateFeatures(): readonly IMotionFeatureCase[] {
  return [...carefulRises(), carefulSit(), ...hops(), twirl(), tugSleeve(), toddlerWalk(), plopDown()];
}

const ARMRESTS = { left: siteOf("chair", "leftArm"), right: siteOf("chair", "rightArm") } as const;

const ARMCHAIR = () => fixture("chair", AutoMovieArchetypeSeat.create({
  location: LOCATION, kind: "armchair", mass: 20, seatWidth: 0.48,
}, 1), at(0, 0, -0.3));

/** From an armchair, once by its arms and once by the thighs. */
function carefulRises(): readonly IMotionFeatureCase[] {
  const promises: readonly IMotionFeaturePromise[] = [
    actingOrder("braced", "rock1", "rock1Back", "rock2", "rock2Back", "seatOff", "standing", "released"),
    // The trunk rocks ahead on the seat and comes back.
    goes("rock1", 0.05), goes("rock2", 0.05), goes("rock1Back", -0.05, "rock1"),
    { type: "contact", part: "seat", with: "chair", open: true, during: actingDuring("start", "rock2Back") },
    { type: "contact", part: "seat", open: false, during: actingAt("standing") },
    actingRises("hipLeft", "seatOff", "standing", { minimum: 0.2 }),
    // The stance steadies itself for a second before the hands let go.
    { type: "last", from: actingEvent("standing"), to: actingEvent("released"), minimum: 1 - 1e-6, maximum: 1 + 1e-6 },
    ...feetStay(), { type: "end", base: "standing" },
  ];
  const seated = AutoMovieMotionHumanSeatedTransitions.sit({
    seat: siteOf("chair", "seat"), descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5,
  });
  return [
    scene("age-careful-rise-armrests", Age.elderlyCarefulTransitions({ ...Age.CAREFUL.rise, hands: ARMRESTS }), [
      ...promises,
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "contact", part: `${side}Hand`, with: "chair", open: true, during: actingDuring("braced", "released"),
      })),
    ], [seated], [ARMCHAIR()]),
    scene("age-careful-rise-thighs", Age.elderlyCarefulTransitions({ ...Age.CAREFUL.rise, hands: { thighs: 0.6 } }), [
      ...promises,
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "contact", part: `${side}Hand`, open: true, during: actingDuring("braced", "released"),
      })),
    ], [seated], [ARMCHAIR()]),
  ];
}

function carefulSit(): IMotionFeatureCase {
  return scene("age-careful-sit", Age.elderlyCarefulTransitions({
    ...Age.CAREFUL.sit, hands: ARMRESTS, seat: { carrier: "chair", point: "seat" },
  }), [
    actingOrder("braced", "seatContact", "seated", "released"),
    // The hands bear before the seat does.
    ...SIDES.map((side): IMotionFeaturePromise => ({
      type: "contact", part: `${side}Hand`, with: "chair", open: true, during: actingDuring("braced", "released"),
    })),
    { type: "contact", part: "seat", open: false, during: actingAt("braced") },
    { type: "contact", part: "seat", with: "chair", open: true, during: actingDuring("seatContact", "end") },
    actingRises("hipLeft", "braced", "seatContact", { maximum: -0.2 }),
    ...feetStay(), { type: "end", base: "seated" },
  ], [AutoMovieMotionHumanEveryday.stand({ hold: 0.3 })], [ARMCHAIR()]);
}

/** Three hops on each foot. */
function hops(): readonly IMotionFeatureCase[] {
  return SIDES.map((foot) => {
    const other = foot === "left" ? "right" : "left";
    const x = foot === "left" ? 0.05 : -0.05;
    return scene(`age-hop-${foot}`, Age.childPlayfulLocomotion({
      ...Age.PLAYFUL.hop, foot, marks: [world(x, 0, 0.25), world(x, 0, 0.5), world(x, 0, 0.75)],
    }), [
      actingOrder("tuck", "leave1", "land1", "leave2", "land2", "leave3", "land3"),
      ...[1, 2, 3].flatMap((k): IMotionFeaturePromise[] => [
        {
          // Off the floor with both feet halfway through each hop.
          type: "height", bones: ["leftFoot", "rightFoot", "leftToes", "rightToes"], minimum: 0,
          during: { type: "at", instants: [{ type: "share", from: actingEvent(`leave${k}`), to: actingEvent(`land${k}`), share: 0.5 }] },
        },
        { type: "contact", part: `${foot}Foot`, open: true, during: actingAt(`land${k}`) },
        { type: "contact", part: `${other}Foot`, open: false, during: actingAt(`land${k}`) },
      ]),
      { type: "bend", bone: `${other}LowerLeg`, axis: "flexion", minimum: 60, during: actingDuring("leave1", "land3") },
      actingPast("palmLeft", "left", "shoulderLeft", actingAt("leave1", "land3"), 0.2),
      actingPast("palmRight", "right", "shoulderRight", actingAt("leave1", "land3"), 0.2),
      {
        type: "travel", point: { type: "region", region: sided("sole", foot) }, along: { x: 0, y: 0, z: 1 },
        from: actingEvent("start"), to: actingEvent("end"), minimum: 0.6,
      },
      { type: "end", base: "standing" },
    ]);
  });
}

function twirl(): IMotionFeatureCase {
  return scene("age-twirl", Age.childPlayfulLocomotion(Age.PLAYFUL.twirl), [
    actingOrder("step1", "step2", "step3", "step4", "step5"),
    // Half way round the face looks back; at the end it looks ahead again.
    actingPast("sternum", "behind", "upperBack", actingAt("step3"), 0),
    actingPast("sternum", "ahead", "upperBack", actingAt("end"), 0.1),
    {
      type: "apart", a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "palmRight" }, minimum: 1,
      during: actingDuring("step1", "step5"),
    },
    { type: "end", base: "standing" },
  ]);
}

/** A small person beside a tall one whose hand hangs within reach. */
function tugSleeve(): IMotionFeatureCase {
  return {
    ...socialActCase({
      name: "age-tug-sleeve",
      performers: [
        { subject: "a", body: "f-small" }, { subject: "b", body: "m-average", at: { x: 0.1, y: 0, z: 0.5 }, yaw: 180 },
      ],
      tracks: [
        ["a", "act", () => Age.childPlayfulLocomotion({
          ...Age.PLAYFUL.tugSleeve, side: "right", approach: 0.7,
          cuff: {
            // The palm comes down on the cuff from the small one's side.
            type: "proportional", of: siteOf("b", "wristLeft"), axes: "world", facing: { y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
          }, face: siteOf("b", "noseBridge"),
        })],
        ["b", "act", () => Age.sleeveTugged({
          tugs: Age.PLAYFUL.tugSleeve.tugs, cycle: Age.PLAYFUL.tugSleeve.cycle, recover: 0.8,
          give: { leftShoulder: [0, -5, 0], leftUpperArm: [8, 0, 0] },
        })],
      ],
      order: ["tug", "tugEnd", "end"],
    }),
    promises: [
      actingOrder("tug", "tugEnd"),
      {
        type: "meet", a: { type: "region", region: "indexPadRight" }, b: { type: "region", subject: "b", region: "wristLeft" },
        during: actingDuring("tug", "tugEnd"),
      },
      {
        type: "aim", bone: "head", at: { type: "region", subject: "b", region: "noseBridge" }, maximum: 20,
        during: actingAt("tugEnd"),
      },
      {
        // The first pull is at its lowest halfway through the first of three.
        type: "bend", subject: "b", bone: "leftUpperArm", axis: "flexion", minimum: 4,
        since: { type: "event", subject: "b", action: "act", event: "start" },
        during: { type: "at", instants: [{
          type: "share", from: { type: "event", subject: "b", action: "act", event: "start" },
          to: { type: "event", subject: "b", action: "act", event: "tugged" }, share: 1 / 6,
        }] },
      },
      { type: "end", base: "standing" },
    ],
  };
}

function toddlerWalk(): IMotionFeatureCase {
  const carried = actingDuring("carried", "carriedEnd");
  return scene("age-toddler-walk", Age.toddlerWalk({ ...Age.TODDLER, to: { x: 0, y: 0, z: 2 } }), [
    actingOrder("carried", "totter", "totterHeld", "carriedEnd"),
    {
      type: "meet", a: { type: "joint", bone: "hips" }, b: { type: "world", point: { x: 0, y: 0, z: 2 } }, on: "floor", within: 0.02,
      during: actingAt("arrive"),
    },
    // Both hands ride above the shoulders all the way, and the feet stay apart.
    ...SIDES.map((side) => actingPast(sided("palm", side), "above", sided("shoulder", side), carried)),
    actingPast("heelLeft", "left", "heelRight", carried, 0.08),
    { type: "end", base: "standing" },
  ]);
}

function plopDown(): IMotionFeatureCase {
  return scene("age-plop-down", Age.plopDown(Age.PLOP), [
    { type: "contact", part: "seat", open: true, during: actingDuring("seatContact", "end") },
    actingRises("hipLeft", "start", "seatContact", { maximum: -0.4 }),
    { type: "last", from: actingEvent("start"), to: actingEvent("seatContact"), minimum: 0.45 - 1e-6, maximum: 0.45 + 1e-6 },
    { type: "end", base: "seated" },
  ]);
}

function feetStay(): readonly IMotionFeaturePromise[] {
  return SIDES.map((side) => actingMoves(sided("sole", side), "start", "end", { maximum: 0.002 }));
}

/** The chest goes these metres ahead by an instant, back when negative. */
function goes(to: string, metres: number, from: string = "braced"): IMotionFeaturePromise {
  return {
    type: "travel", point: { type: "region", region: "sternum" }, along: { x: 0, y: 0, z: 1 },
    from: actingEvent(from), to: actingEvent(to), ...(metres < 0 ? { maximum: metres } : { minimum: metres }),
  };
}

function scene(
  name: string,
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
  before: readonly IAutoMovieMotionHumanPlay[] = [],
  props: NonNullable<IMotionFeatureCase["props"]> = [],
): IMotionFeatureCase {
  let chain: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a", LOCATION);
  for (const [i, opening] of before.entries()) chain = chain.play({ id: `before${i + 1}`, ...opening });
  return {
    name, location: LOCATION, promises, performers: [{ subject: "a", body: "m-average" }],
    ...(props.length === 0 ? {} : { props }),
    composition: chain.play({ id: "act", ...play }),
  };
}
