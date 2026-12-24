import { AutoMovieArchetypeCloth, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanGestureGreeting as Greeting } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureGreeting";
import { HAND_BREADTHS, HANDS, NECK_OVER_HIPS } from "../internal/bodyLengths";
import { actPromises as See } from "../internal/actPromises";
import { facePromises } from "../internal/facePromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast,
  actingRises,
} from "./actingCase";
import { SOFT_SOLVER } from "../internal/SOFT_SOLVER";
import { socialActCase } from "../internal/socialActCase";
import { workCase } from "./workCase";

const { at, fixture, world } = socialActCase;
const LOCATION = here();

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
      actingPast(sided("middleTip", side), "above", sided("wrist", side), actingAt("stroke", "strokeEnd"), { minimum: 1.15, per: HAND_BREADTHS }),
      manner === "subtle"
        ? actingPast(sided("shoulder", side), "above", sided("palm", side), actingAt("stroke"))
        : actingPast(sided("middleTip", side), "above", sided("shoulder", side), actingAt("stroke"), { minimum: 1.15, per: HAND_BREADTHS }),
      ...(manner === "enthusiastic" ? [actingPast(sided("palm", side), "above", "crown", actingAt("stroke"))] : []),
      manner === "royalParade" ? {
        // The hand turns on the spot: the thumb goes round and the palm stays.
        type: "travel", point: { type: "region", region: sided("thumbTip", side) }, from: actingEvent("stroke"), to: far, minimum: 0.35, per: HAND_BREADTHS,
      } : {
        type: "travel", point: { type: "region", region: sided("middleTip", side) }, along: { x: out, y: 0, z: 0 },
        from: actingEvent("stroke"), to: far, minimum: 0.7, per: HAND_BREADTHS,
      },
      ...(manner === "royalParade" ? [] : [trailed(side, repeat.count)]),
      still(side),
      ...facePromises(Greeting.WAVES[manner].body.face, actingAt("stroke")),
    ]);
  });
}

/**
 * The hand lags its forearm: at one and the same place of the arc it is bent toward the
 * thumb on the way out and toward the little finger on the way back. A stiff hand is bent
 * alike, to the tolerance of an attitude.
 */
function trailed(side: AutoMovieHumanSide, count: number): IMotionFeaturePromise {
  const passing = (share: number): IMotionFeatureCase.IShare => ({
    type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: share / count,
  });
  return {
    type: "bend", bone: `${side}Hand`, axis: "abduction", since: passing(0.25),
    during: { type: "at", instants: [passing(0.75)] }, maximum: -ATTITUDE,
  };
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
    actingPast("palmLeft", "left", "palmRight", actingAt("stroke"), { minimum: 1.05, per: HANDS }),
    // A cycle leans to one side in its first half and to the other in its second.
    swayed(1 / (4 * repeat.count), swayDegrees), swayed(3 / (4 * repeat.count), -swayDegrees),
  ]);
}

/** The first wave is over before the feet go, and the last one is made on the way, looking back. */
function farewell(): IMotionFeatureCase {
  const face = { x: 0, y: 1.6, z: 2 } as const;
  const away = { x: 3, y: 0, z: -0.5 } as const;
  /** The head is turned to the person left. */
  const looks = (event: string, maximum: number): IMotionFeaturePromise =>
    ({ type: "aim", bone: "head", at: { type: "world", point: face }, during: actingAt(event), maximum });
  return workCase({ name: "gesture-farewell", play: Greeting.farewellTurnAndWave({
    ...Greeting.FAREWELL, side: "right", approach: 0.5,
    partner: { type: "world", transform: { position: face, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    walk: { to: away },
  }), promises: [
    actingOrder("wave", "waveEnd", "farewell", "farewellEnd", "walked"),
    actingPast("middleTipRight", "above", "shoulderRight", actingAt("wave", "farewell"), { minimum: 0.6, per: HAND_BREADTHS }),
    // The way leads more than a right angle off the person. So the head looks back over the shoulder
    // where it is within half of one, the eyes taking the rest, and along the way where it is past 75 degrees.
    looks("wave", ATTITUDE), looks("farewell", 45),
    { type: "aim", bone: "head", at: { type: "world", point: face }, during: actingAt("walked"), minimum: 75 },
    { type: "travel", measure: "floor", point: { type: "root" }, from: actingEvent("start"), to: actingEvent("waveEnd"), maximum: 1.1, per: HAND_BREADTHS },
    See.arrives("a", away.x, away.z, actingAt("end")),
    // The hand is down again before the walk is over.
    actingPast("hipRight", "above", "middleTipRight", actingAt("walked")),
    { type: "end", base: "standing" },
  ] });
}

/** The trunk goes as deep as stated over planted feet, with the hands where they belong. */
function bowing(): readonly IMotionFeatureCase[] {
  const arms = { casual: "sides", polite: "claspedFront", formal: "overHeart", deepApology: "knees" } as const;
  const deepest: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
  /** Both palms are on the seams as the trunk sets out, and here once it is down. */
  const slid = (to: "thighFront" | "knee"): readonly IMotionFeaturePromise[] => (["left", "right"] as const).flatMap((side) => [
    actingMeets(sided("palm", side), sided("thighOuter", side), actingAt("laid")),
    actingMeets(sided("palm", side), sided(to, side), deepest),
  ]);
  return (["casual", "polite", "formal", "deepApology"] as const).map((depth) => {
    const { degrees } = Greeting.BOWS[depth];
    return actingCase(`gesture-bow-${depth}`, Greeting.bow({ ...Greeting.BOWS[depth], arms: arms[depth] }), [
      actingOrder("stroke", "strokeLeave"),
      // The line from the hips to the neck inclines by these degrees.
      See.slants(See.joint("a", "hips"), See.joint("a", "neck"), { x: 0, y: 0, z: 1 }, degrees, deepest),
      {
        type: "past", point: { type: "joint", bone: "neck" }, of: { type: "joint", bone: "hips" },
        along: { x: 0, y: 0, z: 1 }, during: deepest,
        minimum: NECK_OVER_HIPS * Math.sin((degrees * Math.PI) / 180),
      },
      ...(arms[depth] === "sides" ? slid("thighFront") : arms[depth] === "knees" ? slid("knee")
        : arms[depth] === "claspedFront" ? [actingMeets("palmRight", "handBackLeft", deepest)]
        : [actingMeets("palmRight", "chestLeft", deepest)]),
      actingRises("crown", "start", "end", { minimum: -SITE, maximum: SITE }),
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
        actingRises(sided("palm", side), "placed", "stroke", { minimum: 0.9, per: HAND_BREADTHS }),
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
      actingPast(sided("sole", backFoot), "behind", sided("sole", front), actingAt("placed", "stroke"), { minimum: 0.8, per: HANDS }),
      {
        type: "travel", measure: "height", point: { type: "joint", bone: "hips" },
        from: actingEvent("placed"), to: actingEvent("stroke"), minimum: -props.depth - SITE, maximum: -props.depth + SITE,
      },
      actingBends("head", "flexion", "stroke", props.nodDegrees),
      actingMoves(sided("sole", front), "start", "end", { maximum: SITE }),
      actingMoves(sided("sole", backFoot), "start", "end", { maximum: SITE }),
      { type: "end", base: "standing" },
    ]);
  });
}

/** The hand is up for as long as stated: over the head, by the ear, for a taxi or against somebody. */
function raising(): readonly IMotionFeatureCase[] {
  const during: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
  return [
    actingCase("gesture-raise-classroom", Greeting.raiseHand({ ...TIMES, side: "right", form: "classroom" }), [
      actingPast("middleTipRight", "above", "crown", during, { minimum: 1.05, per: HANDS }), stretched("right", 1, during), still("right"),
    ]),
    // A place of the author's own: the arm of a tired pupil, half stretched and leaning in.
    actingCase("gesture-raise-tired", Greeting.raiseHand({
      ...TIMES, side: "left", form: "classroom", at: { from: { reach: { out: -10, up: 70, stretch: 0.6 } } },
    }), [
      stretched("left", 0.6, during), actingPast("palmLeft", "above", "shoulderLeft", during, { minimum: 1.05, per: HANDS }),
      actingPast("shoulderLeft", "left", "palmLeft", during), still("left"),
    ]),
    actingCase("gesture-raise-tentative", Greeting.raiseHand({ ...TIMES, side: "left", form: "tentative" }), [
      actingPast("middleTipLeft", "above", "shoulderLeft", during, { minimum: 1.15, per: HAND_BREADTHS }),
      actingPast("crown", "above", "palmLeft", during),
      still("left"),
    ]),
    actingCase("gesture-raise-hailTaxi", Greeting.raiseHand({ ...TIMES, side: "right", form: "hailTaxi" }), [
      actingPast("middleTipRight", "above", "shoulderRight", during, { minimum: 1.55, per: HANDS }),
      actingPast("palmRight", "ahead", "shoulderRight", during, { minimum: 1.05, per: HANDS }),
      actingPast("palmRight", "right", "shoulderRight", during, { minimum: 0.6, per: HAND_BREADTHS }),
      stretched("right", 0.95, during), still("right"),
    ]),
    actingCase("gesture-stop-palm", Greeting.stopPalm({ ...Greeting.STOP_PALM, side: "left" }), [
      stretched("left", 0.95, during), actingPast("palmLeft", "ahead", "shoulderLeft", during, { minimum: 1.85, per: HANDS }),
      { type: "faces", point: { type: "region", region: "palmLeft" }, toward: { x: 0, y: 0, z: 1 }, during, maximum: ATTITUDE },
      actingPast("middleTipLeft", "above", "wristLeft", during, { minimum: 1.35, per: HAND_BREADTHS }),
      ...facePromises(Greeting.STOP_PALM.body.face, during),
      still("left"),
    ]),
  ];
}

/** The wrist is this share of the arm's length away from its shoulder: a straight elbow at 1. */
function stretched(side: AutoMovieHumanSide, share: number, during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  return {
    type: "apart", a: { type: "joint", bone: `${side}UpperArm` }, b: { type: "joint", bone: `${side}Hand` }, during,
    per: { measures: ["upperArm", "forearm"] }, minimum: share - 0.02, maximum: share + 0.02,
  };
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
          ? actingPast(sided("handBack", side), "above", sided("palm", side), actingAt("stroke"), { minimum: 0.12, per: HAND_BREADTHS })
          : actingPast(sided("palm", side), "above", sided("handBack", side), actingAt("stroke"), { minimum: 0.12, per: HAND_BREADTHS }),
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

/** The finger is on the temple, or on the brim, with the palm as the service has it. */
function saluting(): readonly IMotionFeatureCase[] {
  const during: IMotionFeatureCase.Span = actingDuring("stroke", "strokeLeave");
  /** The brim of a hat above and ahead of the temple, metres. */
  const brim = { up: 0.06, ahead: 0.05 } as const;
  /** The fingertip lies this far past the temple, as the brim does. */
  const onBrim = (along: { x: number; y: number; z: number }, metres: number): IMotionFeaturePromise => ({
    type: "past", point: { type: "region", region: "indexTipRight" }, of: { type: "region", region: "templeRight" },
    along, during, minimum: metres - SITE, maximum: metres + SITE,
  });
  const { militaryUS, militaryBritish, casualTwoFinger } = Greeting.SALUTE_STYLES;
  return [
    actingCase("gesture-salute-militaryUS", Greeting.salute({ ...militaryUS, side: "right" }), [
      actingMeets("indexTipRight", "templeRight", during),
      actingPast("handBackRight", "above", "palmRight", during, { minimum: 0.06, per: HAND_BREADTHS }),
      still("right"),
    ]),
    actingCase("gesture-salute-militaryBritish", Greeting.salute({ ...militaryBritish, side: "right" }), [
      actingMeets("indexTipRight", "templeRight", during),
      actingPast("palmRight", "ahead", "handBackRight", during, { minimum: 0.12, per: HAND_BREADTHS }),
      still("right"),
    ]),
    actingCase("gesture-salute-casualTwoFinger", Greeting.salute({ ...casualTwoFinger, side: "left" }), [
      actingOrder("open", "stroke", "strokeLeave"),
      actingMeets("indexTipLeft", "templeLeft", actingAt("open")),
      actingMoves("indexTipLeft", "open", "stroke", { minimum: 0.8, per: HANDS }),
      actingPast("indexTipLeft", "ahead", "templeLeft", actingAt("stroke"), { minimum: 1.15, per: HAND_BREADTHS }),
      still("left"),
    ]),
    // The fingers go to the brim the author names instead of the temple.
    actingCase("gesture-salute-brim", Greeting.salute({
      ...militaryUS, side: "right",
      brim: {
        type: "proportional", of: { type: "link", link: "head" }, axes: "heading",
        x: { from: { type: "site", site: "templeRight" } }, y: { from: { type: "site", site: "templeRight" }, metres: brim.up },
        z: { from: { type: "site", site: "templeRight" }, metres: brim.ahead },
      },
    }), [
      onBrim({ x: 0, y: 1, z: 0 }, brim.up), onBrim({ x: 0, y: 0, z: 1 }, brim.ahead), onBrim({ x: 1, y: 0, z: 0 }, 0),
    ]),
  ];
}

/** The hand that does not signal has not left its place. */
function still(side: AutoMovieHumanSide): IMotionFeaturePromise {
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", "stroke", { maximum: 0.65, per: HAND_BREADTHS });
}

function planted(): readonly IMotionFeaturePromise[] {
  return (["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
    type: "contact", part, kind: "plant", open: true, during: actingDuring("start", "end"),
  }));
}

/** The times of a signal whose preset states none. */
const TIMES = { approach: 0.5, hold: 0.8, retract: 0.5 } as const;

const { FILM_REFINEMENT_ANGLE: ANGLE, FILM_SITE: SITE, FILM_SITE_ATTITUDE: ATTITUDE } = AutoMovieGeometryFilmToleranceOperations;
