import {
  AutoMovieArchetypeCandle, AutoMovieArchetypeLighter, AutoMovieArchetypeRitualProps, AutoMovieArchetypeTabletopSocialProps,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanoidBone, AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide as Side } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRitual as Ritual } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRitual";
import { AutoMovieMotionHumanFloor as Floor } from "../../../templates/locomotion/floor/AutoMovieMotionHumanFloor";
import { socialActCase } from "../internal/socialActCase";
import {
  actingAt, actingBends, actingDuring, actingEvent, actingMeets, actingOrder, actingPast, actingRises, actingSeatedCase,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, region, siteAt, still, TOP, UP, workCase, X } from "./workCase";

const { at, fixture, inHand } = socialActCase;

/** Held poses on a seat, on the feet and on the knees, bows and prayers, and a flame and incense on a bench. */
export function ritualFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...meditations(), warriorOne(), warriorTwo(), ...trees(), folds("childsPose"), folds("prostration"), twist(),
    ...bows(), kneelingPrayer("sternum"), kneelingPrayer("claspedChin"), match(), lighter(), incense(),
  ];
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const DOWN = { x: 0, y: -1, z: 0 } as const;
const HELD = actingDuring("posed", "posedLeave");

/** Down onto the floor with crossed legs. */
const CROSSED = Floor.sitCrossLegged({ kneel: 1, stage: 1, hold: 0.3, side: "left" });
/** Down onto both knees with the hands off the thighs. */
const KNEELING = Everyday.kneel({
  kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hold: 0.3, rise: false, posture: "entered", hands: "free",
});

/** Seconds the pose stands. */
function lasts(seconds: number): IMotionFeaturePromise {
  return { type: "last", from: actingEvent("posed"), to: actingEvent("posedLeave"), minimum: seconds - CLOCK, maximum: seconds + CLOCK };
}

/** A joint has these degrees while the pose stands. */
function bent(bone: AutoMovieHumanoidBone, degrees: number): IMotionFeaturePromise {
  const slack: number = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
  return { type: "bend", bone, axis: "flexion", during: HELD, minimum: degrees - slack, maximum: degrees + slack };
}

function meditations(): readonly IMotionFeatureCase[] {
  const sitting = (hands: Ritual.IMeditate["hands"]) => Ritual.meditateAndYogaPoses({
    kind: "meditate", hands, holdSeconds: 4, body: Ritual.STILLNESS, pace: { settle: 1.2, release: 1 },
  });
  /** The back of each hand on its knee and the palm above it. */
  const onKnees: readonly IMotionFeaturePromise[] = SIDES.flatMap((side) => [
    actingMeets(sided("handBack", side), sided("knee", side), HELD), actingPast(sided("palm", side), "above", sided("handBack", side), HELD),
  ]);
  const jnana = workCase({
    name: "ritual-meditate-jnana", before: [CROSSED], play: sitting("jnana"),
    promises: [
      actingOrder("posed", "posedLeave"), lasts(4), ...onKnees,
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "apart", a: region(sided("thumbTip", side)), b: region(sided("indexTip", side)), during: HELD, maximum: 0.02,
      })),
      { type: "end", base: "seated" },
    ],
  });
  return [
    { ...jnana, performers: [{ subject: "a", body: "m-average", layers: Ritual.SLOW_BREATH }] },
    actingSeatedCase("ritual-meditate-chair", sitting("openKnees"), [
      actingOrder("posed", "posedLeave"), ...onKnees,
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "apart", a: region(sided("thumbTip", side)), b: region(sided("indexTip", side)), during: HELD, minimum: 0.03,
      })),
    ]),
    workCase({
      name: "ritual-meditate-lap", before: [CROSSED], play: sitting("lap"),
      promises: [
        actingOrder("posed", "posedLeave"), actingMeets("handBackRight", "palmLeft", HELD),
        actingPast("palmRight", "above", "palmLeft", HELD), actingPast("palmLeft", "ahead", "abdomen", HELD),
      ],
    }),
    // Hands of the author's own: both palms down on the knees.
    actingSeatedCase("ritual-meditate-own-hands", sitting(SIDES.map((side) => ({
      side, surface: "palm", fingers: "eased", touch: true, at: { type: "site", site: sided("knee", side) },
    }))), [
      actingOrder("posed", "posedLeave"),
      ...SIDES.flatMap((side) => [
        actingMeets(sided("palm", side), sided("knee", side), HELD), actingPast(sided("handBack", side), "above", sided("palm", side), HELD),
      ]),
    ]),
  ];
}

/** The foot goes ahead over the floor and comes back, and the feet are where they were at the end. */
function lunges(side: AutoMovieHumanSide): readonly IMotionFeaturePromise[] {
  return [
    actingOrder("stepped", "posed", "posedLeave", "stepBack", "closed"), lasts(2),
    { type: "contact", part: `${side}Foot`, open: false, during: actingDuring("stepping", "stepped") },
    { type: "travel", point: region(sided("sole", side)), from: actingEvent("start"), to: actingEvent("stepped"), along: AHEAD, minimum: 0.6 },
    ...SIDES.map((foot): IMotionFeaturePromise => ({
      type: "travel", point: region(sided("sole", foot)), from: actingEvent("start"), to: actingEvent("closed"),
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
    })),
    // The front thigh sinks at most to level.
    {
      type: "bend", bone: `${side}UpperLeg`, axis: "flexion", during: HELD,
      maximum: 90 + AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE,
    },
    bent(`${side}LowerLeg`, 85), bent(`${Side.other(side)}LowerLeg`, 0), { type: "end", base: "standing" },
  ];
}

const LUNGE = { holdSeconds: 2, pace: { step: 0.9, sink: 1.2, rise: 1.2 } } as const;

function warriorOne(): IMotionFeatureCase {
  return workCase({
    name: "ritual-warrior-one", play: Ritual.meditateAndYogaPoses({ ...Ritual.POSES.warriorOne, ...LUNGE, side: "left" }),
    promises: [
      ...lunges("left"), ...SIDES.map((side) => actingPast(sided("palm", side), "above", "crown", HELD, 0.1)),
      // Both shoulders face ahead.
      actingPast("shoulderLeft", "left", "shoulderRight", HELD, 0.25),
    ],
  });
}

function warriorTwo(): IMotionFeatureCase {
  return workCase({
    name: "ritual-warrior-two", play: Ritual.meditateAndYogaPoses({ ...Ritual.POSES.warriorTwo, ...LUNGE, side: "right" }),
    promises: [
      ...lunges("right"),
      // The right arm lies over the front leg and the left one behind, both level with the shoulders.
      actingPast("shoulderRight", "ahead", "shoulderLeft", HELD, 0.25), actingPast("palmRight", "ahead", "shoulderRight", HELD, 0.4),
      actingPast("palmLeft", "behind", "shoulderLeft", HELD, 0.4),
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "past", point: region(sided("wrist", side)), of: region(sided("shoulder", side)), along: UP, during: HELD, minimum: -0.1, maximum: 0.1,
      })),
      // The toes of the back foot turn out to the left.
      {
        type: "past", point: { type: "joint", bone: "leftToes" }, of: { type: "joint", bone: "leftFoot" }, along: X,
        during: HELD, minimum: 0.05,
      },
    ],
  });
}

/** The sole lies above the knee of a small body and of a tall one, and below it on the shank. */
function trees(): readonly IMotionFeatureCase[] {
  return [tree("f-small"), tree("m-tall"), tree("m-average", { on: "shank", handsUp: 1 })];
}

function tree(body: string, brace: Ritual.ITree["brace"] = Ritual.POSES.tree.brace): IMotionFeatureCase {
  const onThigh = brace.on === "thigh";
  const posed = workCase({
    name: `ritual-tree-${brace.on}-${body}`,
    play: Ritual.meditateAndYogaPoses({
      ...Ritual.POSES.tree, brace, side: "left", hands: "overhead", holdSeconds: 3, pace: { shift: 0.7, raise: 1.2, lower: 1, settle: 0.5 },
    }),
    promises: [
      actingOrder("lifted", "posed", "posedLeave", "landed"), lasts(3),
      { type: "contact", part: "rightFoot", open: true, during: actingDuring("start", "end") },
      // Hand lengths of the performer above the joint, on the inside of the standing leg.
      {
        type: "past", point: region("soleLeft"), of: { type: "joint", bone: onThigh ? "rightLowerLeg" : "rightFoot" }, along: UP,
        per: { measures: ["hand"] }, minimum: brace.handsUp - 0.3, maximum: brace.handsUp + 0.3, during: HELD,
      },
      {
        type: "past", point: region("soleLeft"), of: region("kneeRight"), along: X, per: { measures: ["hand"] },
        minimum: 0, maximum: 0.8, during: HELD,
      },
      // The raised knee opens to its own side.
      { type: "past", point: region("kneeLeft"), of: region("soleLeft"), along: X, per: { measures: ["thigh"] }, minimum: 0.4, during: HELD },
      actingMeets("palmRight", "palmLeft", HELD), actingPast("palmLeft", "above", "crown", HELD), bent("rightLowerLeg", 0),
      { type: "end", base: "standing" },
    ],
  });
  return { ...posed, performers: [{ subject: "a", body }] };
}

/** A child's pose on the floor, and a prostration on a mat it is laid out for. */
function folds(kind: "childsPose" | "prostration"): IMotionFeatureCase {
  const pace = { palms: 0.9, fold: 0.9, unfold: 0.9, rise: 0.9 } as const;
  const onMat = kind === "prostration";
  const { prayerMat } = AutoMovieArchetypeRitualProps.REFERENCE;
  const folded = workCase({
    name: onMat ? "ritual-prostration-mat" : "ritual-childs-pose", before: [KNEELING],
    // The knees come down about a thigh behind where the feet stood.
    ...(onMat ? {
      props: [fixture("mat", AutoMovieArchetypeRitualProps.create({ location: LOCATION, id: "mat", kind: "prayerMat", ...prayerMat }), at(0, 0, -0.26))],
    } : {}),
    play: onMat
      ? Ritual.formalBowAndPrayer({ kind, folded: Ritual.PROSTRATION, mat: "mat", holdSeconds: 1.5, pace })
      : Ritual.meditateAndYogaPoses({ kind, folded: Ritual.CHILDS_POSE, holdSeconds: 1.5, pace }),
    promises: [
      actingOrder("palms", "posed", "posedLeave", "palmsLeave"), lasts(1.5),
      ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
        type: "contact", part, open: true, during: actingDuring("palms", "palmsLeave"), ...(onMat ? { with: "mat" } : {}),
      })),
      { type: "contact", part: "head", open: true, during: HELD, ...(onMat ? { with: "mat" } : {}) },
      { type: "contact", part: "head", open: false, during: actingAt("palms", "palmsLeave") },
      ...(onMat ? [{ type: "meet" as const, a: region("forehead"), b: siteAt("mat", "foreheadZone"), during: HELD }] : []),
      actingRises("forehead", "start", "posed", { maximum: -0.6 }), actingRises("forehead", "posedLeave", "end", { minimum: 0.6 }),
      { type: "end", base: "kneeling" },
    ],
  });
  return onMat
    ? { ...folded, performers: [{ subject: "a", body: "m-average", at: { x: 0, y: prayerMat.thickness, z: 0 } }] }
    : folded;
}

function twist(): IMotionFeatureCase {
  return workCase({
    name: "ritual-seated-twist", before: [CROSSED],
    play: Ritual.meditateAndYogaPoses({ ...Ritual.POSES.twist, side: "left", holdSeconds: 2, pace: { turn: 1.2, release: 1 } }),
    promises: [
      actingOrder("posed", "posedLeave"), lasts(2), actingMeets("palmRight", "kneeLeft", HELD),
      actingPast("palmLeft", "behind", "hipLeft", HELD, 0.1), actingPast("shoulderRight", "ahead", "shoulderLeft", HELD, 0.15),
      { type: "end", base: "seated" },
    ],
  });
}

function bows(): readonly IMotionFeatureCase[] {
  return ([["casual15", "sides"], ["respectful30", "claspedFront"], ["deep45", "palmsTogether"]] as const).map(([depth, hands]) => {
    const { degrees, holdSeconds } = Ritual.FORMAL_BOWS[depth];
    return workCase({
      name: `ritual-bow-${depth}`, play: Ritual.formalBowAndPrayer({ kind: "formalBow", ...Ritual.FORMAL_BOWS[depth], hands }),
      promises: [
        actingOrder("posed", "posedLeave"), lasts(holdSeconds),
        // The chest runs ahead of the hips by the depth of the bow, over a trunk of half a metre.
        {
          type: "travel", point: region("sternum"), from: actingEvent("start"), to: actingEvent("posed"), along: DOWN,
          minimum: 0.3 * (1 - Math.cos(degrees * Math.PI / 180)),
        },
        actingRises("sternum", "posedLeave", "end", { minimum: 0.3 * (1 - Math.cos(degrees * Math.PI / 180)) }),
        ...(hands === "sides"
          ? SIDES.map((side) => actingMeets(sided("palm", side), sided("thighOuter", side), HELD))
          : [actingMeets("palmRight", hands === "claspedFront" ? "handBackLeft" : "palmLeft", HELD)]),
      ],
    });
  });
}

function kneelingPrayer(hands: Ritual.IKneelingPrayer["hands"]): IMotionFeatureCase {
  return workCase({
    name: `ritual-kneeling-prayer-${hands}`, before: [KNEELING],
    play: Ritual.formalBowAndPrayer({ kind: "kneelingPrayer", hands, nodDegrees: 20, holdSeconds: 2, pace: { join: 1, part: 0.9 } }),
    promises: [
      actingOrder("posed", "posedLeave"), lasts(2), actingMeets("palmRight", "palmLeft", HELD),
      actingBends("head", "flexion", "posed", 20), actingPast("palmLeft", "below", "chin", HELD), { type: "end", base: "kneeling" },
    ],
  });
}

/** A candle 15 cm high on the bench, and its wick. */
const CANDLE = fixture("candle", AutoMovieArchetypeCandle.create({
  location: here(),
  id: "candle", length: 0.15, diameter: 0.022, mass: 0.05,
}), at(-0.1, TOP, 0.5));

/** The burning place goes to the wick, stays and leaves it. */
function kindled(prop: string, site: string): readonly IMotionFeaturePromise[] {
  return [
    { type: "apart", a: siteAt(prop, site), b: siteAt("candle", "light"), during: actingDuring("caught", "caughtLeave"), maximum: 0.012 },
    { type: "last", from: actingEvent("caught"), to: actingEvent("caughtLeave"), minimum: 0.8 - CLOCK, maximum: 0.8 + CLOCK },
    { type: "apart", a: siteAt(prop, site), b: siteAt("candle", "light"), during: actingAt("end"), minimum: 0.15 },
  ];
}

function match(): IMotionFeatureCase {
  const { matchStick } = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
  return workCase({
    name: "ritual-light-match",
    props: [BENCH, CANDLE, inHand(
      "match", AutoMovieArchetypeTabletopSocialProps.create({ location: LOCATION, id: "match", kind: "matchStick", ...matchStick }), "right", "grip",
    )],
    play: Ritual.formalBowAndPrayer({
      kind: "light", hand: "right", igniter: { prop: "match", site: "head" },
      // One centimetre above the wick, the stick ahead and down.
      wick: facing(-0.1, TOP + 0.16, 0.5, { x: 0, y: -0.6, z: 0.8 }, { x: 0, y: 0.8, z: 0.6 }),
      shake: {
        at: { out: 0.7, up: 0, ahead: 0.9, fingers: { x: -0.3, y: 0.5, z: 0.8 }, palm: { x: -1, y: 0, z: 0 } },
        to: { out: 0.9, up: -0.1, ahead: 0.9, fingers: { x: -0.1, y: 0.1, z: 1 }, palm: { x: -1, y: 0, z: 0 } },
        count: 2, pace: { clear: 0.4, shake: 0.5 },
      },
      pace: { reach: 0.8, catch: 0.8, withdraw: 0.6 },
    }),
    promises: [actingOrder("caught", "caughtLeave", "shaking", "out"), ...kindled("match", "head"), gripsOn("right", "match", "grip", "start", "end")],
  });
}

function lighter(): IMotionFeatureCase {
  return workCase({
    name: "ritual-light-lighter",
    props: [BENCH, CANDLE, inHand(
      "lighter", AutoMovieArchetypeLighter.create({ location: LOCATION, id: "lighter", model: "J26" }), "right", "grip", { wheel: 0, valve: 0 },
    )],
    play: Ritual.formalBowAndPrayer({
      kind: "light", hand: "right", igniter: { prop: "lighter", site: "flame" },
      wick: facing(-0.1, TOP + 0.16, 0.5, { x: 0.8, y: -0.6, z: 0 }, AHEAD), pace: { reach: 0.8, catch: 0.8, withdraw: 0.6 },
    }),
    promises: [actingOrder("caught", "caughtLeave"), ...kindled("lighter", "flame")],
  });
}

function incense(): IMotionFeatureCase {
  const { create, REFERENCE } = AutoMovieArchetypeRitualProps;
  return workCase({
    name: "ritual-plant-incense",
    props: [
      BENCH, fixture("burner", create({ location: LOCATION, id: "burner", kind: "incenseBurner", ...REFERENCE.incenseBurner }), at(-0.1, TOP, 0.5)),
      inHand("incense", create({ location: LOCATION, id: "incense", kind: "incenseStick", ...REFERENCE.incenseStick }), "right", "grip"),
    ],
    play: Ritual.formalBowAndPrayer({
      kind: "plantIncense", hand: "right", stick: "incense", burner: "burner", depth: 0.02, above: 0.08,
      pace: { place: 1.4, withdraw: 0.7 },
    }),
    promises: [
      actingOrder("incensePlaced"),
      { type: "meet", a: siteAt("incense", "tip"), b: siteAt("burner", "ashSocket"), on: "floor", during: actingDuring("incensePlaced", "end") },
      { type: "past", point: siteAt("incense", "tip"), of: siteAt("burner", "ashSocket"), along: UP, during: actingAt("incensePlaced"), minimum: 0.19 },
      still("incense", "tip", "incensePlaced", "end"), goesTo("incense", "tip", "start", "incensePlaced", undefined, 0.2),
      { type: "contact", part: "rightHand", with: "incense", open: false, during: actingAt("end") },
    ],
  });
}

/** Seconds that adding up the phases rounds away. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
const LOCATION = here();
