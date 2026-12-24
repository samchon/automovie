import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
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

const LOCATION = here();

const SIDES = ["left", "right"] as const;

/** Every movement of an age shows what sets it apart: the hands that bear, the foot that hops, the wide step. */
export function ageStateFeatures(): readonly IMotionFeatureCase[] {
  return [...carefulRises(), carefulSit(), ...hops(), twirl(), tugSleeve(), ...toddlerWalks(), ...plops()];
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
    seat: { carrier: "chair", point: "seat" }, descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5,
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
  return ([["left", "f-small"], ["right", "m-tall"]] as const).map(([foot, body]) => {
    const other = foot === "left" ? "right" : "left";
    const x = foot === "left" ? 0.05 : -0.05;
    return scene(`age-hop-${foot}`, Age.childPlayfulLocomotion({
      ...Age.PLAYFUL.hop, foot, marks: [world(x, 0, 0.25), world(x, 0, 0.5), world(x, 0, 0.75)],
    }), [
      actingOrder("tuck", "leave1", "land1", "leave2", "land2", "leave3", "land3"),
      ...[1, 2, 3].flatMap((k): IMotionFeaturePromise[] => [
        {
          // Free fall rises by g t² / 8 to the middle of its time, 7 cm in 0.24 s, on a body of any size.
          type: "travel", measure: "height", point: { type: "region", region: sided("sole", foot) }, minimum: 0.05,
          from: actingEvent(`leave${k}`),
          to: { type: "share", from: actingEvent(`leave${k}`), to: actingEvent(`land${k}`), share: 0.5 },
        },
        // The leg is bent before the push: the hips come up to the instant they leave the floor.
        actingRises(sided("hip", foot), k === 1 ? "tuck" : `land${k - 1}`, `leave${k}`, { minimum: 0.02 }),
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
    ], [], [], body);
  });
}

function twirl(): IMotionFeatureCase {
  return scene("age-twirl", Age.childPlayfulLocomotion(Age.PLAYFUL.twirl), [
    actingOrder("step1", "step2", "step3", "step4", "step5"),
    // Half way round the face looks back; at the end it looks ahead again.
    actingPast("sternum", "behind", "upperBack", actingAt("step3"), 0),
    actingPast("sternum", "ahead", "upperBack", actingAt("end"), 0.1),
    {
      type: "apart", a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "palmRight" },
      per: { measures: ["upperArm", "forearm"] }, minimum: 1.8, during: actingDuring("step1", "step5"),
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

/** The same shares of the leg on a small body and on a tall one. */
function toddlerWalks(): readonly IMotionFeatureCase[] {
  const carried = actingDuring("carried", "carriedEnd");
  return (["f-small", "m-tall"] as const).map((body) => scene(`age-toddler-walk-${body}`, Age.toddlerWalk({ ...Age.TODDLER, to: { x: 0, y: 0, z: 2 } }), [
    actingOrder("carried", "totter", "totterHeld", "carriedEnd"),
    {
      type: "meet", a: { type: "joint", bone: "hips" }, b: { type: "world", point: { x: 0, y: 0, z: 2 } }, on: "floor", within: 0.02,
      during: actingAt("arrive"),
    },
    // Both hands ride above the shoulders all the way, and the feet stay apart.
    ...SIDES.map((side) => actingPast(sided("palm", side), "above", sided("shoulder", side), carried)),
    {
      type: "past", point: { type: "region", region: "heelLeft" }, of: { type: "region", region: "heelRight" }, along: { x: 1, y: 0, z: 0 },
      per: { measures: ["hipHeight"] }, minimum: 0.1, during: carried,
    },
    { type: "end", base: "standing" },
  ], [], [], body));
}

/** Short legs and long ones: the seat lands where they let it, the soles stay. */
function plops(): readonly IMotionFeatureCase[] {
  return (["f-small", "m-tall", "m-short-legged"] as const).map((body) => scene(`age-plop-down-${body}`, Age.plopDown(Age.PLOP), [
    { type: "contact", part: "seat", open: true, during: actingDuring("seatContact", "end") },
    {
      type: "travel", measure: "height", point: { type: "region", region: "hipLeft" }, per: { measures: ["hipHeight"] }, maximum: -0.7,
      from: actingEvent("start"), to: actingEvent("seatContact"),
    },
    ...SIDES.flatMap((side): IMotionFeaturePromise[] => [
      {
        type: "contact", part: `${side}Foot`, open: true, during: actingDuring("start", "end"),
      },
      // The knees stand up between the seat and the soles.
      actingPast(sided("knee", side), "above", sided("hip", side), actingDuring("seatContact", "end"), 0.05),
    ]),
    ...feetStay(),
    { type: "last", from: actingEvent("start"), to: actingEvent("seatContact"), minimum: 0.45 - 1e-6, maximum: 0.45 + 1e-6 },
    { type: "end", base: "seated" },
  ], [], [], body));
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
  body: string = "m-average",
): IMotionFeatureCase {
  let chain: AutoMovieMotionHumanChainCore = AutoMovieMotionHumanChain.subject("a", LOCATION);
  for (const [i, opening] of before.entries()) chain = chain.play({ id: `before${i + 1}`, ...opening });
  return {
    name, location: LOCATION, promises, performers: [{ subject: "a", body }],
    ...(props.length === 0 ? {} : { props }),
    composition: chain.play({ id: "act", ...play }),
  };
}
