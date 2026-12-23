import { AutoMovieArchetypeCloth, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieCompilerLocation } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanGestureGreeting as Greeting } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureGreeting";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast,
  actingRises, actingShows,
} from "./actingCase";
import { SOFT_SOLVER } from "../internal/SOFT_SOLVER";
import { socialActCase } from "../internal/socialActCase";
import { workCase } from "./workCase";

const { at, fixture, world } = socialActCase;
const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/gestureGreetingFeatures.ts", line: 1, column: 1,
};

/** A cloth lying on a table: its size, height and near edge, metres. */
const CLOTH = { width: 0.5, length: 0.7, height: 0.752, near: 0.3 } as const;

/** Greetings and signals raise, bow or call with the asked hand, and end where they began. */
export function gestureGreetingFeatures(): readonly IMotionFeatureCase[] {
  return [...waving(), wavingBoth(), farewell(), ...bowing(), ...curtsying(), curtsyWithCloth(), ...raising(), ...calling(), ...saluting()];
}

/** The hand goes out and back as often as asked, at the height its arc states. */
function waving(): readonly IMotionFeatureCase[] {
  return (["friendly", "enthusiastic", "subtle", "royalParade"] as const).map((manner, i) => {
    const side: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
    const { repeat } = Greeting.WAVES[manner];
    const out: number = side === "left" ? 1 : -1;
    /** The far end of the first arc. */
    const far: IMotionFeatureCase.IShare = {
      type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * repeat.count),
    };
    return actingCase(`gesture-wave-${manner}`, Greeting.wave({
      ...Greeting.WAVES[manner], sides: [side], approach: 0.5,
    }), [
      actingOrder("stroke", "strokeEnd", "strokeLeave"),
      actingPast(sided("middleTip", side), "above", sided("wrist", side), actingAt("stroke", "strokeEnd"), 0.1),
      manner === "subtle"
        ? actingPast(sided("shoulder", side), "above", sided("palm", side), actingAt("stroke"))
        : actingPast(sided("middleTip", side), "above", sided("shoulder", side), actingAt("stroke"), 0.1),
      ...(manner === "enthusiastic" ? [actingPast(sided("palm", side), "above", "crown", actingAt("stroke"))] : []),
      manner === "royalParade" ? {
        // The hand turns on the spot: the thumb goes round and the palm stays.
        type: "travel", point: { type: "region", region: sided("thumbTip", side) }, from: actingEvent("stroke"), to: far, minimum: 0.03,
      } : {
        type: "travel", point: { type: "region", region: sided("middleTip", side) }, along: { x: out, y: 0, z: 0 },
        from: actingEvent("stroke"), to: far, minimum: 0.06,
      },
      still(side),
      actingShows("mouthSmileLeft", "stroke", 0.4),
    ]);
  });
}

/** Two waving hands are mirrored, and the trunk sways to each side with them. */
function wavingBoth(): IMotionFeatureCase {
  const { repeat, swayDegrees } = Greeting.WAVES.enthusiastic;
  const swayed = (share: number, degrees: number): IMotionFeaturePromise => ({
    type: "bend", bone: "spine", axis: "abduction", since: actingEvent("stroke"),
    during: { type: "at", instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share }] },
    minimum: degrees - ANGLE, maximum: degrees + ANGLE,
  });
  return actingCase("gesture-wave-both-hands", Greeting.wave({
    ...Greeting.WAVES.enthusiastic, sides: ["left", "right"], approach: 0.5,
  }), [
    actingPast("palmLeft", "above", "crown", actingAt("stroke")),
    actingPast("palmRight", "above", "crown", actingAt("stroke")),
    actingPast("palmLeft", "left", "palmRight", actingAt("stroke"), 0.2),
    // A cycle leans to one side in its first half and to the other in its second.
    swayed(1 / (4 * repeat.count), swayDegrees), swayed(3 / (4 * repeat.count), -swayDegrees),
  ]);
}

/** The first wave is over before the feet go, and the last one is made on the way, looking back. */
function farewell(): IMotionFeatureCase {
  return workCase({ name: "gesture-farewell", play: Greeting.farewellTurnAndWave({
    ...Greeting.FAREWELL, side: "right", approach: 0.5,
    partner: { type: "world", transform: { position: { x: 0, y: 1.6, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    walk: { to: { x: 3, y: 0, z: -0.5 } },
  }), promises: [
    actingOrder("wave", "waveEnd", "farewell", "farewellEnd", "walked"),
    actingPast("middleTipRight", "above", "shoulderRight", actingAt("wave", "farewell"), 0.05),
    { type: "travel", measure: "floor", point: { type: "root" }, from: actingEvent("start"), to: actingEvent("waveEnd"), maximum: 0.1 },
    { type: "travel", measure: "floor", point: { type: "root" }, from: actingEvent("waveEnd"), to: actingEvent("end"), minimum: 2 },
    // The hand is down again before the walk is over.
    actingPast("hipRight", "above", "middleTipRight", actingAt("walked")),
    { type: "end", base: "standing" },
  ] });
}

/** The trunk goes as deep as stated over planted feet, with the hands where they belong. */
function bowing(): readonly IMotionFeatureCase[] {
  const arms = { casual: "sides", polite: "claspedFront", formal: "overHeart", deepApology: "sides" } as const;
  return (["casual", "polite", "formal", "deepApology"] as const).map((depth) => {
    const { degrees } = Greeting.BOWS[depth];
    return actingCase(`gesture-bow-${depth}`, Greeting.bow({ ...Greeting.BOWS[depth], arms: arms[depth] }), [
      actingOrder("stroke", "strokeLeave"),
      // The line from the hips to the neck is about 0.5 m long and inclines by these degrees.
      {
        type: "past", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" },
        along: { x: 0, y: 0, z: 1 }, during: actingDuring("stroke", "strokeLeave"),
        minimum: 0.4 * Math.sin((degrees * Math.PI) / 180),
      },
      arms[depth] === "sides" ? actingMeets("palmRight", "thighOuterRight", actingDuring("stroke", "strokeLeave"))
        : arms[depth] === "claspedFront" ? actingMeets("palmRight", "handBackLeft", actingDuring("stroke", "strokeLeave"))
        : actingMeets("palmRight", "chestLeft", actingDuring("stroke", "strokeLeave")),
      actingRises("crown", "start", "end", { minimum: -SLACK, maximum: SLACK }),
      ...planted(),
    ]);
  });
}

/** Both hands take the cloth's near corners once the foot is behind, lift them and let go on the way up. */
function curtsyWithCloth(): IMotionFeatureCase {
  const skirt = AutoMovieMotionHumanObject.textile({
    id: "skirt", location: LOCATION, frame: at(0, CLOTH.height, CLOTH.near + CLOTH.length / 2),
    subject: AutoMovieArchetypeCloth.create({
      location: LOCATION, id: "skirt", model: "towel",
      width: CLOTH.width, length: CLOTH.length, thickness: 0.0045, arealMass: 0.3,
    }),
  }, {
    columns: 3, rows: 5, friction: 0.4, solver: SOFT_SOLVER,
    colliders: [{ kind: "plane", id: "table", normal: { x: 0, y: 1, z: 0 }, offset: 0.75 }],
  });
  const table = fixture("table", AutoMovieArchetypeTable.create({
    location: LOCATION, kind: "dining", height: 0.75, length: 0.8, mass: 20,
  }, 1), at(0, 0, 0.66));
  const half: number = CLOTH.width / 2;
  return {
    ...actingCase("gesture-curtsy-cloth", Greeting.curtsy({
      ...Greeting.CURTSIES.light, backFoot: "right",
      skirt: {
        prop: "skirt",
        grasp: {
          left: { particle: 0, at: world(half, CLOTH.height, CLOTH.near) },
          right: { particle: 2, at: world(-half, CLOTH.height, CLOTH.near) },
        },
        lifted: { left: world(half, 0.9, CLOTH.near), right: world(-half, 0.9, CLOTH.near) },
      },
    }), [
      actingOrder("placed", "stroke", "strokeLeave", "risen"),
      ...(["left", "right"] as const).flatMap((side): IMotionFeaturePromise[] => [
        { type: "contact", part: `${side}Hand`, kind: "grip", with: "skirt", open: true, during: actingDuring("placed", "stroke") },
        { type: "contact", part: `${side}Hand`, kind: "grip", with: "skirt", open: false, during: actingAt("risen") },
        actingRises(sided("palm", side), "placed", "stroke", { minimum: 0.08 }),
      ]),
    ]),
    props: [skirt, table],
  };
}

/** One foot goes behind the other, the hips sink and rise, and the foot comes back. */
function curtsying(): readonly IMotionFeatureCase[] {
  return ([["light", "right"], ["formal", "left"]] as const).map(([depth, backFoot]) => {
    const props = Greeting.CURTSIES[depth];
    const front: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(backFoot);
    return actingCase(`gesture-curtsy-${depth}`, Greeting.curtsy({ ...props, backFoot }), [
      actingOrder("placed", "stroke", "strokeLeave", "risen"),
      actingPast(sided("sole", backFoot), "behind", sided("sole", front), actingAt("placed", "stroke"), 0.15),
      {
        type: "travel", measure: "height", point: { type: "joint", bone: "hips" },
        from: actingEvent("placed"), to: actingEvent("stroke"), minimum: -props.depth - SLACK, maximum: -props.depth + SLACK,
      },
      actingBends("head", "flexion", "stroke", props.nodDegrees),
      actingMoves(sided("sole", front), "start", "end", { maximum: SLACK }),
      actingMoves(sided("sole", backFoot), "start", "end", { maximum: SLACK }),
      { type: "end", base: "standing" },
    ]);
  });
}

/** The hand is up for as long as stated: over the head, by the ear, for a taxi or against somebody. */
function raising(): readonly IMotionFeatureCase[] {
  const during: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
  return [
    actingCase("gesture-raise-classroom", Greeting.raiseHand({ ...TIMES, side: "right", form: "classroom" }), [
      actingPast("middleTipRight", "above", "crown", during, 0.2), still("right"),
    ]),
    actingCase("gesture-raise-tentative", Greeting.raiseHand({ ...TIMES, side: "left", form: "tentative" }), [
      actingPast("middleTipLeft", "above", "shoulderLeft", during, 0.1),
      actingPast("crown", "above", "palmLeft", during),
      still("left"),
    ]),
    actingCase("gesture-raise-hailTaxi", Greeting.raiseHand({ ...TIMES, side: "right", form: "hailTaxi" }), [
      actingPast("middleTipRight", "above", "shoulderRight", during, 0.3),
      actingPast("palmRight", "ahead", "shoulderRight", during, 0.2),
      actingPast("palmRight", "right", "shoulderRight", during, 0.05),
      still("right"),
    ]),
    actingCase("gesture-stop-palm", Greeting.stopPalm({ ...Greeting.STOP_PALM, side: "left" }), [
      actingPast("palmLeft", "ahead", "shoulderLeft", during, 0.35),
      actingPast("palmLeft", "ahead", "handBackLeft", during, 0.015),
      actingPast("middleTipLeft", "above", "wristLeft", during, 0.12),
      actingShows("browDownLeft", "stroke", 0.4),
      still("left"),
    ]),
  ];
}

/** The fingers curl, or the head tosses, once for each call. */
function calling(): readonly IMotionFeatureCase[] {
  /** The first call at its fullest. */
  const curled = (count: number): IMotionFeatureCase.Span => ({
    type: "at",
    instants: [{ type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * count) }],
  });
  const { headJerk } = Greeting.BECKONS;
  return [
    ...(["palmUpIndex", "palmUpAllFingers", "palmDown"] as const).map((form, i) => {
      const side: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
      const { repeat, curl } = Greeting.BECKONS[form];
      const bent = (bone: "Index" | "Little", degrees: number): IMotionFeaturePromise => ({
        type: "bend", bone: `${side}${bone}Intermediate`, axis: "flexion", since: actingEvent("stroke"),
        during: curled(repeat.count), minimum: degrees - ANGLE, maximum: degrees + ANGLE,
      });
      return actingCase(`gesture-beckon-${form}`, Greeting.beckon({ ...Greeting.BECKONS[form], side, approach: 0.4 }), [
        actingOrder("stroke", "strokeEnd"),
        bent("Index", curl[1]),
        bent("Little", form === "palmUpIndex" ? 0 : curl[1]),
        form === "palmDown"
          ? actingPast(sided("handBack", side), "above", sided("palm", side), actingAt("stroke"), 0.01)
          : actingPast(sided("palm", side), "above", sided("handBack", side), actingAt("stroke"), 0.01),
        still(side),
      ]);
    }),
    actingCase("gesture-beckon-headJerk", Greeting.beckon({ ...headJerk, side: "left" }), [
      actingOrder("stroke", "strokeEnd"),
      ...([["flexion", -1], ["abduction", -1], ["twist", 1]] as const).map(([axis, sign]): IMotionFeaturePromise => ({
        // Up, over to the left and round to the left.
        type: "bend", bone: "head", axis, since: actingEvent("start"), during: curled(headJerk.repeat.count),
        minimum: sign * headJerk.tossDegrees - ANGLE, maximum: sign * headJerk.tossDegrees + ANGLE,
      })),
      still("left"), still("right"),
    ]),
  ];
}

/** The finger is at the temple, or at the brim, with the palm as the service has it. */
function saluting(): readonly IMotionFeatureCase[] {
  const during: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
  const near = (region: "indexTipRight" | "indexTipLeft", temple: "templeRight" | "templeLeft", at: IMotionFeatureCase.Span): IMotionFeaturePromise =>
    ({ type: "apart", a: { type: "region", region }, b: { type: "region", region: temple }, during: at, maximum: 0.06 });
  const { militaryUS, militaryBritish, casualTwoFinger } = Greeting.SALUTE_STYLES;
  return [
    actingCase("gesture-salute-militaryUS", Greeting.salute({ ...militaryUS, side: "right" }), [
      near("indexTipRight", "templeRight", during),
      actingPast("handBackRight", "above", "palmRight", during, 0.005),
      still("right"),
    ]),
    actingCase("gesture-salute-militaryBritish", Greeting.salute({ ...militaryBritish, side: "right" }), [
      near("indexTipRight", "templeRight", during),
      actingPast("palmRight", "ahead", "handBackRight", during, 0.01),
      still("right"),
    ]),
    actingCase("gesture-salute-casualTwoFinger", Greeting.salute({ ...casualTwoFinger, side: "left" }), [
      actingOrder("open", "stroke", "strokeLeave"),
      near("indexTipLeft", "templeLeft", actingAt("open")),
      actingMoves("indexTipLeft", "open", "stroke", { minimum: 0.15 }),
      actingPast("indexTipLeft", "ahead", "templeLeft", actingAt("stroke"), 0.1),
      still("left"),
    ]),
    // The fingers go to the brim the author names instead of the temple.
    actingCase("gesture-salute-brim", Greeting.salute({
      ...militaryUS, side: "right",
      brim: {
        type: "proportional", of: { type: "link", link: "head" }, axes: "heading",
        x: { from: { type: "site", site: "templeRight" } }, y: { from: { type: "site", site: "templeRight" }, metres: 0.06 },
        z: { from: { type: "site", site: "templeRight" }, metres: 0.05 },
      },
    }), [
      actingPast("indexTipRight", "above", "templeRight", during, 0.05),
      actingPast("indexTipRight", "ahead", "templeRight", during, 0.03),
    ]),
  ];
}

/** The hand that does not signal has not left its place. */
function still(side: AutoMovieHumanSide): IMotionFeaturePromise {
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", "stroke", { maximum: 0.06 });
}

function planted(): readonly IMotionFeaturePromise[] {
  return (["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
    type: "contact", part, kind: "plant", open: true, during: actingDuring("start", "end"),
  }));
}

/** The times of a signal whose preset states none. */
const TIMES = { approach: 0.5, hold: 0.8, retract: 0.5 } as const;

/** Metres the body may stand off its entry when a gesture is over. */
const SLACK = 0.02;
const { FILM_REFINEMENT_ANGLE: ANGLE } = AutoMovieGeometryFilmToleranceOperations;
