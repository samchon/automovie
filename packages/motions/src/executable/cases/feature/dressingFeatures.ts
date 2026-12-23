import {
  AutoMovieArchetypeFaceMask, AutoMovieArchetypeHandcuffs, AutoMovieArchetypeHat, AutoMovieArchetypeStageFootwear, AutoMovieArchetypeStageJacket,
} from "@automovie/archetypes";
import type { IAutoMovieMotionFrameTargetOffset } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanWardrobe as Wardrobe } from "../../../templates/everyday/dressing/AutoMovieMotionHumanWardrobe";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRest as Rest } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRest";
import { donned } from "../internal/donned";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingOrder, actingSeatedCase } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { gripsOn, owns, region, siteAt, touches, workCase } from "./workCase";

const { at, inHand, withPartner } = socialActCase;

/** Things put on another person, a mask of one's own, a staged zip, a sleeve left and a shoe drawn on and off. */
export function dressingFeatures(): readonly IMotionFeatureCase[] {
  return [partnerHat(), cuffs(), partnerCoat(), mask(), zip("closeZip"), zip("openZip"), sleeveOut(), shoe("On"), shoe("Off")];
}

const LOCATION = here();
const VISIT = { approach: 0.8, recover: 0.6 } as const;
const PLACED = { setback: 0.06, retreat: 0.06 } as const;

/** Someone who stands with their back to the performer, at arm's reach. */
const TURNED = withPartner(0, 0.45, 0)[1]!;
const waiting = { performer: TURNED, play: Everyday.stand({ hold: 9 }) } as const;

/** What the performer held is worn by the partner from an instant on, and the hand is off it. */
function handedOn(prop: string, event: string): readonly IMotionFeaturePromise[] {
  return [
    { type: "custody", subject: "a", prop, during: actingAt("start") },
    { type: "custody", subject: "b", prop, during: actingDuring(event, "end") },
    touches("right", prop, false, actingAt("end")),
  ];
}

function partnerHat(): IMotionFeatureCase {
  return workCase({
    name: "dressing-partner-hat",
    props: [inHand("hat", AutoMovieArchetypeHat.create({
      location: LOCATION, id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14,
    }, 1), "right", "hold")],
    cast: [waiting],
    play: Wardrobe.dressPartner({ ...VISIT, ...PLACED, prop: "hat", partner: "b", side: "right", region: "crown", point: "wear", hold: 0.4 }),
    promises: [
      actingOrder("placed", "stroke", "relax"), ...handedOn("hat", "stroke"),
      { type: "meet", a: siteAt("hat", "wear"), b: { type: "region", region: "crown", subject: "b" }, during: actingDuring("placed", "end") },
    ],
  });
}

/** The bond of the second wrist is as long as the chain and the cuff it ends in. */
const BOND = 0.12;

function cuffs(): IMotionFeatureCase {
  return workCase({
    name: "dressing-bind-wrists",
    props: [inHand("cuffs", AutoMovieArchetypeHandcuffs.create({
      location: LOCATION, id: "cuffs", model: "700C", perimeter: 0.18, chain: 0.048,
      strand: 0.0035, boxHeight: 0.012, boxWidth: 0.028, boxLength: 0.015, link: 0.003,
    }), "right", "hold")],
    cast: [{ performer: TURNED, play: Rest.handsBehindBack({ ...Rest.HANDS_BEHIND_BACK.promenade, outer: "right", hold: 8 }) }],
    play: Wardrobe.bindPartner({
      // The partner's hands have met behind the back by then.
      approach: 2, recover: 0.6, ...PLACED, prop: "cuffs", partner: "b", side: "right", region: "wristRight", point: "wear", hold: 0.4,
      bond: { to: { type: "site", entity: "b", site: "wristLeft" }, length: BOND },
    }),
    promises: [
      actingOrder("placed", "stroke", "relax"), ...handedOn("cuffs", "stroke"),
      { type: "meet", a: siteAt("cuffs", "wear"), b: { type: "region", region: "wristRight", subject: "b" }, during: actingDuring("placed", "end") },
      {
        type: "apart", a: { type: "region", region: "wristRight", subject: "b" }, b: { type: "region", region: "wristLeft", subject: "b" },
        during: actingDuring("stroke", "end"), maximum: BOND,
      },
    ],
  });
}

function jacket(id: string) {
  return AutoMovieArchetypeStageJacket.create({
    location: LOCATION, id, mass: 0.46, width: 0.39, depth: 0.3, sleeveWidth: 0.19, sleeveLength: 0.04, length: 0.48, zipTravel: ZIP,
  });
}

/** Metres from the open zip to its upper stop. */
const ZIP = 0.15;

/** The collar 16 centimetres above the chest's joint. */
function collar(entity?: string): IAutoMovieMotionFrameTargetOffset {
  return { type: "offset", of: { type: "link", link: "chest", ...(entity === undefined ? {} : { entity }) }, transform: at(0, 0.16, 0) };
}

function partnerCoat(): IMotionFeatureCase {
  return workCase({
    name: "dressing-partner-coat", props: [inHand("coat", jacket("coat"), "right", "backCollar")], cast: [waiting],
    play: Wardrobe.coatPartner({ ...VISIT, ...PLACED, prop: "coat", partner: "b", hand: "right", hold: 0.6, seat: collar("b") }),
    promises: [
      actingOrder("collarReady", "jacketWorn"), ...handedOn("coat", "jacketWorn"),
      gripsOn("right", "coat", "backCollar", "start", "jacketWorn"),
      {
        type: "apart", a: siteAt("coat", "wear"), b: { type: "joint", subject: "b", bone: "chest" },
        during: actingDuring("collarReady", "end"), maximum: 0.17,
      },
    ],
  });
}

/** A mask is neither a hat nor glasses: it sits on the mouth, steadied at the ear. */
function mask(): IMotionFeatureCase {
  return workCase({
    name: "dressing-face-mask",
    props: [inHand("mask", AutoMovieArchetypeFaceMask.create({
      location: LOCATION, id: "mask", kind: "pleatedSurgical", ...AutoMovieArchetypeFaceMask.REFERENCE.pleatedSurgical,
    }), "right", "noseBridge")],
    play: Wardrobe.dress({
      item: { site: "mouth", steadySurface: "indexTip", steadyRegion: { left: "earLeft", right: "earRight" } },
      prop: "mask", hand: "right", approach: 0.6, stroke: 0.35, hold: 0.3, recover: 0.5, ...PLACED,
      ready: { type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", z: { shares: { headRadius: 0.8 } } },
    }),
    promises: [
      actingOrder("ready", "stroke", "relax"), owns("mask", actingDuring("start", "end")),
      { type: "meet", a: siteAt("mask", "wear"), b: region("mouth"), during: actingDuring("stroke", "end") },
      { type: "meet", a: region("indexTipLeft"), b: region("earLeft"), during: actingAt("stroke") },
      touches("right", "mask", false, actingAt("end")),
    ],
  });
}

/** The zip of a worn jacket runs its whole way under the hand and stays there. */
function zip(kind: "closeZip" | "openZip"): IMotionFeatureCase {
  const closes = kind === "closeZip";
  return workCase({
    name: `dressing-${closes ? "close" : "open"}-zip`,
    props: [inHand("jacket", jacket("jacket"), "left", "hold", { zip: closes ? 0 : ZIP })],
    before: [donned("jacket", "left", { type: "link", link: "chest" }, collar())],
    play: Wardrobe.wardrobe({ ...VISIT, prop: "jacket", side: "right", kind, stroke: 0.9 }),
    promises: [
      actingOrder("zipHeld", "strokeEnd"), gripsOn("right", "jacket", "zip", "zipHeld", "strokeEnd"),
      // The body stands still, so what the slider travels in the world it travels on the jacket.
      {
        type: "travel", point: siteAt("jacket", "zip"), from: { type: "event", subject: "a", action: "act", event: "zipHeld" },
        to: { type: "event", subject: "a", action: "act", event: "strokeEnd" }, measure: "height",
        ...(closes ? { minimum: 0.9 * ZIP } : { maximum: -0.9 * ZIP }),
      },
      touches("right", "jacket", false, actingAt("end")),
    ],
  });
}

function sleeveOut(): IMotionFeatureCase {
  const passage = { approach: 0.4, passage: 0.6, recover: 0.4, prop: "jacket", side: "right" } as const;
  return workCase({
    name: "dressing-sleeve-out", props: [inHand("jacket", jacket("jacket"), "left", "hold")],
    before: [
      donned("jacket", "left", { type: "link", link: "chest" }, collar()), Wardrobe.thread({ ...passage, kind: "sleeveIn" }),
    ],
    play: Wardrobe.thread({ ...passage, kind: "sleeveOut" }),
    promises: [
      actingOrder("sleeveOpening", "sleeveClear"), owns("jacket", actingDuring("start", "end")),
      // The hand is on the far side of the opening at first and on the near side at last.
      apartFrom("jacket", "rightSleeveOpening", "palmRight", "sleeveClear", { minimum: 0.03 }),
      {
        type: "travel", point: region("palmRight"), from: { type: "event", subject: "a", action: "act", event: "sleeveOpening" },
        to: { type: "event", subject: "a", action: "act", event: "sleeveClear" }, minimum: 0.05,
      },
    ],
  });
}

function apartFrom(
  prop: string, site: string, place: "palmRight" | "heelLeft", event: string, range: IMotionFeaturePromise.IRange,
): IMotionFeaturePromise {
  return { type: "apart", a: siteAt(prop, site), b: region(place), during: actingAt(event), ...range };
}

/** The right hand holds the shoe of the left foot by its loop on the way on, and by its heel on the way off. */
function shoe(way: "On" | "Off"): IMotionFeatureCase {
  const model = AutoMovieArchetypeStageFootwear.create({
    location: LOCATION, id: "shoe", kind: "shoe", length: 0.29, width: 0.11, height: 0.07, mass: 0.35,
  });
  const passage = { approach: 0.7, passage: 0.7, recover: 0.6, prop: "shoe", side: "left" } as const;
  const on = Wardrobe.thread({ ...passage, kind: "footwearOn" });
  const held = inHand("shoe", model, "right", "hold");
  if (way === "On")
    return actingSeatedCase("dressing-shoe-on", on, [
      actingOrder("footwearOpening", "footwearWorn"), gripsOn("right", "shoe", "hold", "start", "footwearWorn"),
      apartFrom("shoe", "wear", "heelLeft", "footwearWorn", { maximum: 0.03 }),
      apartFrom("shoe", "wear", "heelLeft", "end", { maximum: 0.03 }),
      { type: "end", base: "seated" },
    ], [held]);
  return actingSeatedCase("dressing-shoe-off", Wardrobe.thread({ ...passage, kind: "footwearOff" }), [
    actingOrder("footwearOpening", "footwearClear"), apartFrom("shoe", "wear", "heelLeft", "start", { maximum: 0.03 }),
    apartFrom("shoe", "wear", "heelLeft", "footwearClear", { minimum: 0.1 }),
    { type: "end", base: "seated" },
  ], [held], [on]);
}
