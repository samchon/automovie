import { AutoMovieArchetypeBag, AutoMovieArchetypeCloth, AutoMovieArchetypeDressGlove, AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide, IAutoMovieMotionFrameTarget, IAutoMovieVector3,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanWardrobe as Wardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { SOFT_SOLVER } from "../internal/SOFT_SOLVER";
import { donned } from "../internal/donned";
import { socialActCase } from "../internal/socialActCase";
import { softHeld } from "../internal/softHeld";
import { softStrand } from "../internal/softStrand";
import {
  actingAt, actingDuring, actingEvent, actingOrder, actingPast, actingRises, actingSeatedCase,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { BENCH, goesTo, gripOf, gripsOn, owns, region, siteAt, TOP, touches, UP, workCase } from "./workCase";

const { at, inHand, siteOf, withPartner, world } = socialActCase;

/** A coat laid on someone else, small wear on and off, and packs and bags hung on the body and taken down. */
export function wardrobeFeatures(): readonly IMotionFeatureCase[] {
  return [
    drape(), sock("on"), sock("off"), softSock("on"), softSock("off"), gloveOn(), gloveOff(), belt("on"), belt("off"), softBelt("on"), softBelt("off"), packOn(), packOff(),
    ...(["shoulder", "crossbody"] as const).flatMap((style) => [bagOn(style), bagOff(style)]),
  ];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const BEHIND = { x: 0, y: 0, z: -1 } as const;
const DOWN = { x: 0, y: -1, z: 0 } as const;

/** A place on the chest's heading, metres from its joint, its two axes turned as given. */
function onChest(
  x: number, y: number, z: number, facing?: { readonly y: IAutoMovieVector3; readonly z: IAutoMovieVector3 }, entity?: string,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional", of: { type: "link", link: "chest", ...(entity === undefined ? {} : { entity }) }, axes: "heading",
    x: { metres: x }, y: { metres: y }, z: { metres: z }, ...(facing === undefined ? {} : { facing }),
  };
}

function drape(): IMotionFeatureCase {
  const jacket = AutoMovieArchetypeStageJacket.create({
    location: LOCATION, id: "coat", mass: 0.46, width: 0.42, depth: 0.32, sleeveWidth: 0.2, sleeveLength: 0.04, length: 0.55, zipTravel: 0.15,
  });
  const performers = withPartner(0, 0.45, 0);
  const pat = (side: AutoMovieHumanSide) => ({ type: "site", entity: "b", site: sided("shoulder", side) }) as const;
  return workCase({
    name: "wardrobe-drape-coat", props: [inHand("coat", jacket, "right", "shoulderSeamRight")],
    cast: [{ performer: performers[1]!, play: Everyday.stand({ hold: 9 }) }],
    play: Wardrobe.drapeCoatPartner({
      partner: "b", coat: "coat", hand: "right", other: { site: "shoulderSeamLeft", freedom: { type: "fixed" } },
      raised: onChest(0, 0.62, 0, undefined, "b"), seat: onChest(0, 0.2, 0, undefined, "b"), setback: 0.12, retreat: 0.06,
      pats: { on: { left: pat("left"), right: pat("right") }, count: 2, lift: 0.05, pace: { reach: 0.4, cycle: 0.35 } },
      pace: { gather: 0.7, raise: 0.9, lower: 0.9, steady: 0.4, free: 0.4, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("gathered", "raised", "draped", "drapedLeft", "freed", "patted"),
      gripsOn("left", "coat", "shoulderSeamLeft", "gathered", "drapedLeft"),
      { type: "past", point: siteAt("coat", "wear"), of: { type: "region", region: "crown", subject: "b" }, along: UP, during: actingAt("raised"), minimum: 0 },
      goesTo("coat", "wear", "raised", "draped", DOWN, 0.35),
      { type: "custody", subject: "a", prop: "coat", during: actingDuring("start", "draped") },
      { type: "custody", subject: "b", prop: "coat", during: actingAt("end") },
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "meet", a: region(sided("palm", side)), b: { type: "region", region: sided("shoulder", side), subject: "b" }, during: actingAt("patted"),
      })),
    ],
  });
}

function sock(direction: "on" | "off"): IMotionFeatureCase {
  const onto = direction === "on";
  /** Each pad within a hand's breadth of the foot or the leg at a place of the way. */
  const near = (place: "soleLeft" | "heelLeft" | "shinLeft", event: string, maximum: number): readonly IMotionFeaturePromise[] =>
    SIDES.map((side) => ({ type: "apart", a: region(sided("indexPad", side)), b: region(place), during: actingAt(event), maximum }));
  return actingSeatedCase(`wardrobe-sock-${direction}`, Wardrobe.donSocksGlovesBelt({
    item: "sock", direction, side: "left", bent: Wardrobe.SOCK_BEND, cuffHands: 0.8,
    pace: { shift: 0.4, reach: 0.9, open: 0.4, heel: 0.6, draw: 0.6, withdraw: 0.6, lower: 0.6 },
  }), [
    actingOrder("footOff", ...(onto ? ["atToes", "atHeel", "atShin"] : ["atShin", "atHeel", "atToes"]), "handsBack", "footDown"),
    { type: "contact", part: "seat", with: "chair", open: true, during: actingDuring("start", "end") },
    { type: "contact", part: "leftFoot", open: false, during: actingAt("atToes", "atHeel", "atShin") },
    actingRises("soleLeft", "start", "atHeel", { minimum: 0.2 }), actingRises("soleLeft", "atHeel", "end", { maximum: -0.2 }),
    // The ankle lies over the other knee while the hands work.
    { type: "apart", a: { type: "joint", bone: "leftFoot" }, b: { type: "joint", bone: "rightLowerLeg" }, during: actingAt("atToes", "atHeel", "atShin"), maximum: 0.25 },
    ...near("heelLeft", "atHeel", 0.12), ...near("shinLeft", "atShin", 0.25), ...near("soleLeft", "atToes", 0.2),
    { type: "end", base: "seated" },
  ]);
}

/** The rows of a sock laid open before the left foot: its toe end is on the toes, its cuff at the free end. */
const SOCK = { width: 0.09, length: 0.3, columns: 3, rows: 7 } as const;

/** Both hands keep the two corners of the cuff the whole way over the foot, or off it. */
function softSock(direction: "on" | "off"): IMotionFeatureCase {
  const { width, length, columns, rows } = SOCK;
  const corner = columns * (rows - 1);
  const [first, last] = direction === "on" ? ["atToes", "atShin"] : ["atShin", "atToes"];
  const cloth = AutoMovieMotionHumanObject.textile({
    // The toe end lies ahead, so that the first column is on the right.
    id: "sock", location: LOCATION, frame: at(0.1, 0.09, 0.02, 180),
    subject: AutoMovieArchetypeCloth.create({ location: LOCATION, id: "sock", model: "towel", width, length, thickness: 0.002, arealMass: 0.25 }),
  }, {
    columns, rows, friction: 0.5, solver: SOFT_SOLVER,
    anchors: Array.from({ length: columns }, (_, particle) => ({
      id: `toe${particle}`, particle, position: null,
      binding: { kind: "actor-bone" as const, actor: "a", bone: "leftToes" as const, offset: { x: width * (particle / (columns - 1) - 0.5), y: 0.02, z: 0.05 } },
    })),
    colliders: [
      { kind: "body-capsule", id: "foot", actor: "a", capsule: { from: "leftFoot", to: "leftToes", radius: 0.04 } },
      { kind: "body-capsule", id: "shank", actor: "a", capsule: { from: "leftLowerLeg", to: "leftFoot", radius: 0.045 } },
    ],
  });
  return actingSeatedCase(`wardrobe-soft-sock-${direction}`, Wardrobe.donSocksGlovesBelt({
    item: "sock", direction, side: "left", bent: Wardrobe.SOCK_BEND, cuffHands: 0.8,
    sock: { prop: "sock", cuff: { left: corner + columns - 1, right: corner } },
    pace: { shift: 0.4, reach: 0.9, open: 0.4, heel: 0.6, draw: 0.6, withdraw: 0.6, lower: 0.6 },
  }), [
    actingOrder("footOff", first!, "atHeel", last!, "handsBack", "footDown"), ...SIDES.flatMap((side) => softHeld(side, "sock", first!, last!)),
  ], [cloth]);
}

/** The flat left hand before the chest, its palm down and its fingers ahead and across. */
const SHOWN = { out: 0.3, up: 0, ahead: 1, fingers: { x: -0.5, y: 0.2, z: 0.8 }, palm: { x: 0, y: -1, z: 0 } } as const;
/** The right index from above onto the back of that hand. */
const PRESS = { place: { upMetres: 0.012, fingers: { x: -0.6, y: -0.6, z: 0.5 }, palm: { x: 0, y: -0.7, z: -0.7 } }, seconds: 0.3 } as const;

function glove() {
  return AutoMovieArchetypeDressGlove.create({
    location: LOCATION, id: "glove", kind: "leather", side: "left", ...AutoMovieArchetypeDressGlove.REFERENCE.leather,
  });
}

/** The wrist of the worn left glove, +Y toward the fingers and +Z out of the palm. */
const WRIST: IAutoMovieMotionFrameTarget = {
  type: "aimed", at: { type: "link", link: "leftHand" }, toward: { type: "link", link: "leftMiddleProximal" },
  roll: { type: "link", link: "leftLittleProximal" },
};

function gloveOn(): IMotionFeatureCase {
  return workCase({
    name: "wardrobe-glove-on", props: [inHand("glove", glove(), "right", "cuffPull")],
    play: Wardrobe.donSocksGlovesBelt({
      item: "glove", direction: "on", side: "left", glove: "glove", shown: SHOWN, seat: WRIST, pull: 0.2, press: PRESS,
      pace: { present: 0.8, pull: 0.9, free: 0.3, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("shown", "gloveWorn", "gloveFree", "webIndex", "webMiddle", "webRing"),
      gripsOn("right", "glove", "cuffPull", "start", "gloveWorn"), touches("right", "glove", false, actingAt("end")),
      {
        type: "apart", a: siteAt("glove", "wear"), b: { type: "joint", bone: "leftHand" }, during: actingDuring("gloveWorn", "end"), maximum: 0.02,
      },
      { type: "apart", a: siteAt("glove", "wear"), b: { type: "joint", bone: "leftHand" }, during: actingAt("start"), minimum: 0.2 },
      ...(["Index", "Middle", "Ring"] as const).map((digit): IMotionFeaturePromise => ({
        type: "apart", a: region("indexPadRight"), b: { type: "joint", bone: `left${digit}Proximal` }, during: actingAt(`web${digit}`), maximum: 0.03,
      })),
    ],
  });
}

function gloveOff(): IMotionFeatureCase {
  return workCase({
    name: "wardrobe-glove-off", props: [BENCH, inHand("glove", glove(), "right", "cuffPull")],
    before: [donned("glove", "right", { type: "link", link: "leftHand" }, WRIST)],
    play: Wardrobe.donSocksGlovesBelt({
      item: "glove", direction: "off", side: "left", glove: "glove", shown: SHOWN,
      clear: onChest(-0.05, 0.25, 0.4, { y: { x: -0.6, y: 0.8, z: 0 }, z: BEHIND }),
      down: { type: "rest", on: world(-0.2, TOP, 0.5) }, pace: { present: 0.8, reach: 0.4, pull: 0.7, place: 0.8, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("shown", "gloveTaken", "gloveOff", "glovePlaced"), gripsOn("right", "glove", "middleTipPull", "gloveTaken", "glovePlaced"),
      { type: "apart", a: siteAt("glove", "wear"), b: { type: "joint", bone: "leftHand" }, during: actingAt("gloveTaken"), maximum: 0.02 },
      { type: "apart", a: siteAt("glove", "wear"), b: { type: "joint", bone: "leftHand" }, during: actingAt("gloveOff"), minimum: 0.18 },
    ],
  });
}

function belt(direction: "on" | "off"): IMotionFeatureCase {
  const row = ["atHip", "behindBack", "atFront", "threaded", "pinned", "tucked"];
  return workCase({
    name: `wardrobe-belt-${direction}`,
    play: Wardrobe.donSocksGlovesBelt({
      item: "belt", direction, hand: "right", pace: { reach: 0.6, behind: 0.6, around: 0.8, fasten: 0.5, withdraw: 0.6 },
    }),
    promises: [
      actingOrder(...(direction === "on" ? row : [...row].reverse())),
      ...SIDES.flatMap((side): readonly IMotionFeaturePromise[] => [
        actingPast(sided("palm", side), "behind", "lowerBack", actingAt("behindBack")),
        actingPast(sided("palm", side), "ahead", "abdomen", actingAt("atFront")),
      ]),
      { type: "apart", a: region("indexPadLeft"), b: region("indexPadRight"), during: actingAt("behindBack"), maximum: 0.12 },
      actingPast("palmRight", "right", "hipRight", actingAt("atHip")),
    ],
  });
}

/** The right hand takes the tongue behind the back, the left one brings it round to the buckle; and the reverse. */
function softBelt(direction: "on" | "off"): IMotionFeatureCase {
  const [length, particles] = [1.1, 23] as const;
  const [first, last] = direction === "on" ? ["atHip", "tucked"] : ["tucked", "atHip"];
  const [lead, follow] = direction === "on" ? ["right", "left"] as const : ["left", "right"] as const;
  return workCase({
    name: `wardrobe-soft-belt-${direction}`,
    props: [softStrand({
      id: "strap", bone: "hips", offset: { x: 0, y: 0.05, z: 0.13 }, root: { x: 0, y: 1, z: 0.13 }, length, diameter: 0.02, linearMass: 0.2, particles,
    })],
    play: Wardrobe.donSocksGlovesBelt({
      item: "belt", direction, hand: "right", strap: { prop: "strap", tongue: { hand: particles - 1, other: particles - 2 } },
      pace: { reach: 0.6, behind: 0.6, around: 0.8, fasten: 0.5, withdraw: 0.6 },
    }),
    promises: [
      actingOrder(first!, "behindBack", last!), ...softHeld(lead, "strap", first!, "behindBack"), ...softHeld(follow, "strap", "behindBack", last!),
    ],
  });
}

/** A pack of 42 by 30 by 14 centimetres with 3 kilograms in it, its straps standing 12 centimetres off the panel. */
function pack() {
  return AutoMovieArchetypeBag.create({
    location: LOCATION, id: "pack", kind: "backpack", wear: { strapClearance: 0.12 }, width: 0.3, height: 0.42, depth: 0.14, handleDiameter: 0.025, mass: 0.8, load: 3,
  }, 1);
}

const OPENINGS = { left: "leftStrapOpening", right: "rightStrapOpening" } as const;
/** The back panel upright against the upper back. */
const ON_BACK = onChest(0, 0, -0.13, { y: { x: 0, y: 0, z: 1 }, z: UP });

function packOn(): IMotionFeatureCase {
  return workCase({
    name: "wardrobe-backpack-on", props: [inHand("pack", pack(), "left", "handle")],
    play: Wardrobe.donBackpackOrBag({
      style: "backpack", direction: "on", bag: "pack", lead: "right", openings: OPENINGS,
      swung: onChest(-0.1, 0, -0.35, { y: { x: 0, y: 0, z: 1 }, z: UP }), seat: ON_BACK, setback: 0.1, shrugDegrees: 12, leanDegrees: 4,
      pace: { swing: 1, seat: 0.6, reach: 0.5, thread: 0.6, free: 0.3, settle: 0.3, grip: 0.4, hold: 0.8, withdraw: 0.5 },
    }),
    promises: [
      actingOrder("swung", "packWorn", "leadOpening", "leadThrough", "handleLeft", "otherOpening", "otherThrough", "settled", "strapsHeld"),
      owns("pack", actingDuring("start", "end")), gripsOn("left", "pack", "handle", "start", "leadThrough"),
      { type: "past", point: siteAt("pack", "wearBack"), of: region("sternum"), along: BEHIND, during: actingDuring("packWorn", "end"), minimum: 0.05 },
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "meet", a: gripOf(side), b: siteAt("pack", `${side}Strap`), during: actingAt("strapsHeld"),
      })),
      actingRises("shoulderLeft", "otherThrough", "settled", { minimum: 0.005 }),
      touches("left", "pack", false, actingAt("end")), touches("right", "pack", false, actingAt("end")),
    ],
  });
}

function packOff(): IMotionFeatureCase {
  return workCase({
    name: "wardrobe-backpack-off", props: [BENCH, inHand("pack", pack(), "left", "handle")],
    before: [donned("pack", "left", { type: "link", link: "chest" }, ON_BACK, "wearBack")],
    play: Wardrobe.donBackpackOrBag({
      style: "backpack", direction: "off", bag: "pack", lead: "right", openings: OPENINGS,
      swung: onChest(0.25, 0, 0.1, { y: { x: 0, y: 0, z: 1 }, z: UP }), down: { type: "rest", on: world(0.1, TOP, 0.55) },
      pace: { reach: 0.6, thread: 0.6, grip: 0.7, swing: 0.9, place: 0.8, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("otherOpening", "otherThrough", "bagTaken", "leadOpening", "leadThrough", "swung", "bagPlaced"),
      gripsOn("left", "pack", "handle", "bagTaken", "bagPlaced"),
      { type: "past", point: siteAt("pack", "handle"), of: region("sternum"), along: BEHIND, during: actingAt("bagTaken"), minimum: 0.05 },
      { type: "past", point: siteAt("pack", "handle"), of: region("sternum"), along: BEHIND, during: actingAt("bagPlaced"), maximum: -0.2 },
    ],
  });
}

/** A tote whose strap is hung on the left shoulder by the right hand. */
function tote() {
  return AutoMovieArchetypeBag.create({ location: LOCATION, id: "bag", kind: "tote", width: 0.34, height: 0.32, depth: 0.16, handleDrop: 0.18, strapDrop: 0.58, handleDiameter: 0.025, mass: 0.6, load: 1 }, 1);
}

/** The strap over the left shoulder, along the body or across it. */
function onShoulder(style: "shoulder" | "crossbody"): IAutoMovieMotionFrameTarget {
  const along = style === "shoulder" ? { x: 0, y: 0, z: 1 } : { x: -0.6, y: 0, z: 0.8 };
  return {
    type: "proportional", of: siteOf("a", "shoulderLeft"), axes: "heading", facing: { y: UP, z: along },
  };
}

function bagOn(style: "shoulder" | "crossbody"): IMotionFeatureCase {
  return workCase({
    name: `wardrobe-bag-${style}-on`, props: [inHand("bag", tote(), "right", "strap")],
    play: Wardrobe.donBackpackOrBag({
      style, direction: "on", shoulder: "left", hand: "right", bag: "bag",
      over: style === "shoulder" ? onChest(0.1, 0.25, 0.3) : onChest(0, 0.6, 0.05), seat: onShoulder(style), setback: 0.06,
      pace: { raise: 1, lower: 0.7, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("strapOver", "bagPlaced"), owns("bag", actingDuring("start", "end")),
      { type: "apart", a: siteAt("bag", "strap"), b: region("shoulderLeft"), during: actingDuring("bagPlaced", "end"), maximum: 0.03 },
      touches("right", "bag", false, actingAt("end")),
      ...(style === "shoulder" ? [] : [{
        type: "past" as const, point: siteAt("bag", "strap"), of: region("crown"), along: UP, during: actingAt("strapOver"), minimum: 0,
      }]),
    ],
  });
}

function bagOff(style: "shoulder" | "crossbody"): IMotionFeatureCase {
  return workCase({
    name: `wardrobe-bag-${style}-off`, props: [BENCH, inHand("bag", tote(), "right", "strap")],
    before: [donned("bag", "right", { type: "site", site: "shoulderLeft" }, onShoulder(style), "strap")],
    play: Wardrobe.donBackpackOrBag({
      style, direction: "off", shoulder: "left", hand: "right", bag: "bag",
      over: style === "shoulder" ? onChest(0.1, 0.25, 0.3) : onChest(0, 0.6, 0.05), down: { type: "rest", on: { type: "world", transform: at(-0.05, TOP, 0.55) } },
      pace: { reach: 0.6, raise: 0.8, place: 1, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("bagTaken", "strapOver", "bagPlaced"), gripsOn("right", "bag", "strap", "bagTaken", "bagPlaced"),
      { type: "last", from: actingEvent("bagTaken"), to: actingEvent("strapOver"), minimum: 0.8 - CLOCK, maximum: 0.8 + CLOCK },
      touches("right", "bag", false, actingAt("end")),
      { type: "past", point: siteAt("bag", "strap"), of: region("sternum"), along: BEHIND, during: actingAt("end"), maximum: -0.2 },
    ],
  });
}

/** Seconds that adding up the phases rounds away. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
const LOCATION = here();
