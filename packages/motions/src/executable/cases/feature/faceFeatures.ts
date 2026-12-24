import {
  AutoMovieArchetypeAshtray, AutoMovieArchetypeCamera, AutoMovieArchetypeCigarette, AutoMovieArchetypeHandFan, AutoMovieArchetypeLighter,
  AutoMovieArchetypePhone, AutoMovieArchetypeTabletopSocialProps,
} from "@automovie/archetypes";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { faceFrame } from "../../../internal/gesture/faceFrame";
import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanFace as Face } from "../../../templates/everyday/tasks/AutoMovieMotionHumanFace";
import { AutoMovieMotionHumanGait } from "../../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import { donned } from "../internal/donned";
import { socialActCase } from "../internal/socialActCase";
import {
  actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingOrder, actingPast, actingRises, actingShows,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, owns, region, siteAt, TOP, touches, UP, workCase, X } from "./workCase";

const { at, inHand, loose, siteOf } = socialActCase;

/** The time read off the wrist, a phone read and filmed with, and the acts of smoking. */
export function faceFeatures(): readonly IMotionFeatureCase[] {
  return [...watches(), ...phones(), ...films(), photographing(), selfie(), fanning(), ...smoking()];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;

function watches(): readonly IMotionFeatureCase[] {
  return ([["neutral", "left"], ["relieved", "right"], ["late", "left"]] as const).map(([mood, wears]) => {
    const look = Face.WATCH_READS[mood];
    const wrist = sided("wrist", wears);
    const finger = sided("indexPad", AutoMovieMotionHumanSide.other(wears));
    const cuff = mood === "neutral" ? { cuff: { from: 0.9, to: 0.74, seconds: 0.35 } } : {};
    return actingCase(`face-read-watch-${mood}`, Face.checkWatch({ ...look, ...cuff, wears, approach: 0.5, recover: 0.5 }), [
      actingOrder("atWatch", ...(mood === "neutral" ? ["nudged"] : ["reacted"])),
      actingRises(wrist, "start", "atWatch", { minimum: 0.15 }), actingPast(wrist, "ahead", "sternum", actingAt("atWatch"), 0.15),
      ...(["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise =>
        ({ type: "aim", bone, at: region(wrist), during: actingAt("atWatch"), maximum: 5 })),
      // The dial is on the back of the wrist, turned up and to the eyes.
      { type: "faces", point: region(sided("handBack", wears)), toward: { x: 0, y: 0.8, z: -0.6 }, during: actingAt("atWatch"), maximum: 30 },
      ...(mood !== "neutral" ? [actingShows(mood === "relieved" ? "mouthSmileLeft" : "jawOpen", "reacted", 0.35)] : [
        actingApart(finger, wrist, actingAt("atWatch"), { maximum: 0.08 }),
        // The sleeve goes toward the elbow.
        {
          type: "travel" as const, point: region(finger), from: actingEvent("atWatch"), to: actingEvent("nudged"), minimum: 0.025, maximum: 0.06,
        },
      ]),
    ]);
  });
}

function phone() {
  return AutoMovieArchetypePhone.create({ location: LOCATION, id: "phone", model: "iphone16" });
}

/** A place on the display, metres up toward the top of the phone and over the glass. */
function onGlass(up: number, over: number): IAutoMovieMotionFrameTarget {
  return { type: "offset", of: siteOf("phone", "screen"), transform: at(0, over, -up) };
}

function phones(): readonly IMotionFeatureCase[] {
  const shared = {
    phone: "phone", hand: "right", view: facing(-0.08, 1.3, 0.36, { x: 0, y: 0.5, z: -0.8660254 }, { x: 0, y: -0.8660254, z: -0.5 }),
    raise: 0.6, glance: 0.5, read: 0.6, lower: 0.6,
  } as const;
  const look = (["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise =>
    ({ type: "aim", bone, at: siteAt("phone", "screen"), during: actingAt("atSheet", "read"), maximum: 5 }));
  // The phone stands with its display on the thigh.
  const pocket: IAutoMovieMotionFrameTarget = faceFrame("pocketFrontRight", { x: 0, y: 0, z: -1 }, DOWN);
  const wears = { type: "site", site: "pocketFrontRight" } as const;
  return [
    workCase({
      name: "face-scroll-phone",
      props: [inHand("phone", phone(), "right", "grip")],
      play: Face.checkPhone({
        ...shared, wake: { digit: "thumb", press: 0.1, hold: 0.1, release: 0.15 },
        scrolls: { count: 2, from: onGlass(-0.035, 0), to: onGlass(0.005, 0), hover: onGlass(-0.02, 0.015), reach: 0.3, drag: 0.25, lift: 0.12, back: 0.2 },
      }),
      promises: [
        actingOrder("atSheet", "woken", "scroll1", "scroll1End", "scroll2", "scroll2End", "read"), ...look,
        { type: "apart", a: region("thumbPadRight"), b: siteAt("phone", "sideButtonPad"), maximum: 0.012, during: actingAt("woken") },
        ...["scroll1", "scroll2"].map((stroke) => goesOnGlass(stroke)),
        owns("phone", actingAt("end")),
      ],
    }),
    workCase({
      name: "face-phone-from-pocket",
      props: [inHand("phone", phone(), "right", "grip")],
      before: [donned("phone", "right", wears, pocket, "screen")],
      play: Face.checkPhone({
        ...shared, take: { grip: "grip" },
        stow: { target: { type: "wear", on: wears, seat: pocket }, via: "screen", withdraw: 0.5 },
      }),
      promises: [
        actingOrder("phoneTaken", "atSheet", "read", "phonePlaced"), ...look, touches("right", "phone", false, actingAt("start")),
        touches("right", "phone", true, actingDuring("phoneTaken", "phonePlaced")), touches("right", "phone", false, actingAt("end")),
        goesTo("phone", "screen", "phoneTaken", "atSheet", UP, 0.3),
        {
          type: "meet", a: siteAt("phone", "screen"), b: region("pocketFrontRight"), during: actingAt("start", "end"),
        },
      ],
    }),
  ];
}

/** The pad of the thumb goes up over the display as it scrolls. */
function goesOnGlass(stroke: string): IMotionFeaturePromise {
  return {
    type: "travel", point: region("thumbPadRight"), from: actingEvent(stroke), to: actingEvent(`${stroke}End`), along: UP, minimum: 0.02,
  };
}

/** Metres between the display and the back of an iPhone 16, whose line turns with the lens, and up its case. */
const THICKNESS = 0.0078;
const HEIGHT = 0.1476;

function films(): readonly IMotionFeatureCase[] {
  const tap = { key: onGlass(-0.05, 0), hover: onGlass(-0.05, 0.015), dwell: 0.1, lift: 0.1 } as const;
  const shared = { phone: "phone", hand: "right", raise: 0.7, settle: 0.3, lower: 0.6 } as const;
  /** Off the line from the lens to its target, which a lens within 3 degrees of it keeps. */
  const offLine: number = THICKNESS * Math.sin(3 * Math.PI / 180);
  const held = () => inHand("phone", phone(), "right", "grip");
  // From (0, 1.35, 0.4) to (1.5, 1.35, 2.6), and the level direction across it.
  const across = { x: 0.8262364, y: 0, z: -0.5633430 };
  const lensToTarget: readonly IMotionFeaturePromise[] = [
    {
      type: "past", point: siteAt("phone", "lens"), of: siteAt("phone", "screen"), along: across, during: actingDuring("framed", "filmed"),
      minimum: -offLine, maximum: offLine,
    },
    {
      type: "past", point: siteAt("phone", "lens"), of: siteAt("phone", "screen"), along: { x: 0.5633430, y: 0, z: 0.8262364 },
      during: actingDuring("framed", "filmed"), minimum: THICKNESS * 0.9,
    },
  ];
  return [
    workCase({
      name: "face-film-portrait",
      props: [held()],
      play: Face.recordSmartphoneVideo({
        ...shared, from: facing(0, 1.35, 0.4, AHEAD, DOWN), target: facing(1.5, 1.35, 2.6, UP, AHEAD), start: tap, stop: tap, seconds: 1.5,
        follow: { most: 25, feet: "planted" },
      }),
      promises: [
        actingOrder("framed", "recorded", "rolling", "stopped", "filmed"), ...lensToTarget,
        ...["recorded", "stopped"].map((instant): IMotionFeaturePromise => ({
          type: "apart", a: region("thumbPadRight"), b: siteAt("phone", "screen"), maximum: 0.06, during: actingAt(instant),
        })),
        { type: "past", point: siteAt("phone", "topEdge"), of: siteAt("phone", "microphone"), along: UP, minimum: 0.14, during: actingAt("rolling") },
        touches("left", "phone", false, actingDuring("start", "end")),
      ],
    }),
    workCase({
      name: "face-film-landscape",
      props: [held()],
      play: Face.recordSmartphoneVideo({
        ...shared, second: "topEdge", from: facing(0, 1.35, 0.4, AHEAD, { x: -1, y: 0, z: 0 }),
        target: facing(1.5, 1.35, 2.6, UP, AHEAD), seconds: 1.5, follow: { most: 25, feet: "planted" },
      }),
      promises: [
        actingOrder("framed", "rolling", "filmed"),
        // The receiver on the front lies 2 percent of the height nearer the top than the lens, and the top is on the left.
        {
          type: "past", point: siteAt("phone", "lens"), of: siteAt("phone", "earpiece"), along: across, during: actingDuring("framed", "filmed"),
          minimum: -0.02 * HEIGHT - offLine, maximum: -0.02 * HEIGHT + offLine,
        },
        {
          type: "past", point: siteAt("phone", "lens"), of: siteAt("phone", "earpiece"), along: UP, during: actingDuring("framed", "filmed"),
          minimum: -offLine, maximum: offLine,
        },
        touches("left", "phone", true, actingDuring("framed", "filmed")),
        { type: "past", point: siteAt("phone", "topEdge"), of: siteAt("phone", "microphone"), along: X, minimum: 0.1, during: actingAt("rolling") },
        { type: "past", point: siteAt("phone", "topEdge"), of: siteAt("phone", "microphone"), along: UP, minimum: -0.01, maximum: 0.01, during: actingAt("rolling") },
      ],
    }),
    workCase({
      name: "face-film-a-walker",
      props: [held()],
      cast: [{
        performer: { subject: "b", body: "m-average", at: { x: -1.6, y: 0, z: 2.4 }, yaw: 90 },
        play: AutoMovieMotionHumanGait.walk({ to: { x: 2.2, y: 0, z: 2.4 } }),
      }],
      play: Face.recordSmartphoneVideo({
        ...shared,
        // Before the chest that turns after the walker.
        from: {
          type: "proportional", of: { type: "link", link: "chest" }, axes: "heading", y: { metres: 0.1 }, z: { metres: 0.38 },
          facing: { y: AHEAD, z: DOWN },
        },
        target: { type: "site", entity: "b", site: "sternum" }, start: tap, seconds: 3.5, follow: { most: 40, feet: "pivot" },
      }),
      promises: [
        actingOrder("framed", "recorded", "rolling", "filmed"),
        // The walker comes from the right and ends far on the left.
        { type: "past", point: siteAt("phone", "lens"), of: siteAt("phone", "screen"), along: X, during: actingAt("framed"), maximum: -0.001 },
        { type: "past", point: siteAt("phone", "lens"), of: siteAt("phone", "screen"), along: X, during: actingAt("filmed"), minimum: 0.003 },
        // The left hip goes back as the hips turn left.
        actingPast("hipRight", "ahead", "hipLeft", actingAt("filmed"), 0.05),
      ],
    }),
  ];
}

function photographing(): IMotionFeatureCase {
  return workCase({
    name: "face-photograph",
    props: [inHand("camera", AutoMovieArchetypeCamera.create({ location: LOCATION, id: "camera", model: "grIII" }), "right", "grip")],
    play: Face.photograph({ prop: "camera", target: facing(0, 1.4, 3, UP, AHEAD), approach: 0.7, hold: 0.8, recover: 0.6 }),
    promises: [
      actingOrder("atCamera", "release"),
      { type: "meet", a: siteAt("camera", "screen"), b: region("noseBridge"), during: actingAt("atCamera", "release") },
      // The camera points ahead, so its front is past its screen.
      { type: "past", point: siteAt("camera", "lens"), of: siteAt("camera", "screen"), along: AHEAD, during: actingAt("atCamera"), minimum: 0.02 },
      // From the eyes at about 1.63 m to 1.4 m over 2.85 m, so a little below the level.
      { type: "faces", point: siteAt("camera", "lens"), toward: { x: 0, y: -0.0804426, z: 0.9967593 }, during: actingDuring("atCamera", "release"), maximum: 4 },
      touches("left", "camera", true, actingDuring("atCamera", "release")), touches("left", "camera", false, actingAt("end")),
      owns("camera", actingAt("end")),
    ],
  });
}

/** The phone at arm's length above the eyes, its screen back at them. */
function selfie(): IMotionFeatureCase {
  return workCase({
    name: "face-selfie-phone",
    props: [inHand("phone", phone(), "right", "grip")],
    play: Face.selfie({
      hand: "right", prop: "phone", approach: 0.7, hold: 0.8, recover: 0.6,
      target: {
        type: "proportional", of: { type: "site", site: "noseBridge" }, axes: "heading", x: { metres: -0.1 }, y: { metres: 0.06 }, z: { shares: { upperArm: 0.9, forearm: 0.6 } },
        facing: { y: { x: 0, y: -0.12, z: -0.99 }, z: DOWN },
      },
    }),
    promises: [
      actingOrder("atCamera", "release"),
      { type: "past", point: siteAt("phone", "screen"), of: region("noseBridge"), along: AHEAD, during: actingDuring("atCamera", "release"), minimum: 0.35 },
      { type: "past", point: siteAt("phone", "screen"), of: region("noseBridge"), along: UP, during: actingAt("atCamera"), minimum: 0.04, maximum: 0.08 },
      { type: "faces", point: siteAt("phone", "screen"), toward: { x: 0, y: -0.1203, z: -0.9927 }, during: actingDuring("atCamera", "release"), maximum: 4 },
      // The top of the phone is up.
      { type: "past", point: siteAt("phone", "topEdge"), of: siteAt("phone", "microphone"), along: UP, minimum: 0.14, during: actingAt("atCamera") },
      owns("phone", actingAt("end")),
    ],
  });
}

/** A paddle fan before the face, its blade to the face and its handle down, goes away and back. */
function fanning(): IMotionFeatureCase {
  const before = (ahead: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site: "cheekRight" }, axes: "heading", x: { metres: -0.02 }, y: { metres: -0.04 }, z: { metres: ahead },
    facing: { y: { x: 0, y: 0, z: -1 }, z: DOWN },
  });
  const during = actingDuring("atFace", "taskEnd");
  return workCase({
    name: "face-fan-held",
    props: [inHand("fan", AutoMovieArchetypeHandFan.create({
      location: LOCATION, id: "fan", kind: "paddle", ...AutoMovieArchetypeHandFan.REFERENCE.paddle,
    }), "right", "grip")],
    play: Face.fanSelf({
      hand: "right", prop: "fan", point: "face", target: before(0.2), to: before(0.3), strokes: 5, strokeSeconds: 2, approach: 0.6, hold: 0.3, recover: 0.6,
    }),
    promises: [
      actingOrder("atFace", "release"),
      { type: "swings", point: siteAt("fan", "face"), along: AHEAD, count: 5, least: 0.08, during },
      // The blade looks at the face, never comes nearer than 12 cm, and the hand stays below it.
      { type: "faces", point: siteAt("fan", "face"), toward: { x: 0, y: 0, z: -1 }, during, maximum: 5 },
      { type: "apart", a: siteAt("fan", "face"), b: region("nose"), during, minimum: 0.12, maximum: 0.36 },
      { type: "past", point: siteAt("fan", "grip"), of: siteAt("fan", "face"), along: DOWN, during, minimum: 0.1 },
      owns("fan", actingAt("end")),
    ],
  });
}

function smoking(): readonly IMotionFeatureCase[] {
  return [...matches(), lighting(), breathing(), ashes()];
}

function matches(): readonly IMotionFeatureCase[] {
  const { matchbox, matchStick } = AutoMovieArchetypeTabletopSocialProps.REFERENCE;
  const props = () => [
    inHand("match", AutoMovieArchetypeTabletopSocialProps.create({ location: LOCATION, id: "match", kind: "matchStick", ...matchStick }), "right", "grip"),
    inHand("box", AutoMovieArchetypeTabletopSocialProps.create({ location: LOCATION, id: "box", kind: "matchbox", ...matchbox }), "left", "sleeve"),
  ];
  return ([false, true] as const).map((windy) => workCase({
    name: windy ? "face-strike-match-shielded" : "face-strike-match",
    props: props(),
    play: Face.strikeMatchAndSmokeCycle({
      stage: "strikeMatch", hand: "right", match: "match", matchbox: "box",
      // The strip faces the right hand, the box runs ahead.
      box: facing(0.06, 1.2, 0.34, { x: -1, y: 0, z: 0 }, DOWN), strike: { from: -0.02, to: 0.02, lean: { x: 0, y: -0.8, z: -0.6 } }, setback: 0.03,
      flame: {
        type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", y: { metres: -0.01 }, z: { metres: 0.1 },
        facing: { y: { x: 0.6, y: 0.5, z: -0.62 }, z: UP },
      },
      ...(windy ? { shield: { outMetres: 0.08, fingers: UP, palm: { x: -1, y: 0, z: 0 } } } : {}),
      shake: {
        at: { out: 0.7, up: 0, ahead: 0.9, fingers: { x: -0.3, y: 0.5, z: 0.8 }, palm: { x: -1, y: 0, z: 0 } },
        to: { out: 0.9, up: -0.1, ahead: 0.9, fingers: { x: -0.1, y: 0.1, z: 1 }, palm: { x: -1, y: 0, z: 0 } }, count: 2,
      },
      pace: { ready: 0.6, set: 0.2, strike: 0.2, flare: 0.5, carry: 0.6, light: 0.8, clear: 0.4, shake: 0.5, withdraw: 0.5 },
    }),
    promises: [
      actingOrder("set", "struck", "flared", "lit", "shaking", "out"),
      { type: "apart", a: siteAt("match", "head"), b: siteAt("box", "strikeStrip"), during: actingAt("set", "struck"), minimum: 0.016, maximum: 0.024 },
      goesTo("match", "head", "set", "struck", AHEAD, 0.035),
      { type: "past", point: siteAt("match", "head"), of: siteAt("box", "strikeStrip"), along: X, during: actingAt("readied", "flared"), maximum: -0.025 },
      { type: "apart", a: siteAt("match", "head"), b: region("mouth"), during: actingAt("lit"), minimum: 0.09, maximum: 0.11 },
      // The burning head is ahead of the fingers that hold it.
      { type: "past", point: siteAt("match", "head"), of: siteAt("match", "grip"), along: X, during: actingAt("lit"), minimum: 0.01 },
      goesTo("match", "head", "litLeft", "shaking", DOWN, 0.1),
      // Out to the right and back, twice.
      { type: "swings", point: siteAt("match", "head"), along: { x: -1, y: 0, z: 0 }, count: 2, least: 0.02, during: actingDuring("shaking", "out") },
      ...(windy
        ? [{ type: "apart" as const, a: region("palmLeft"), b: siteAt("match", "head"), during: actingAt("lit"), minimum: 0.05, maximum: 0.1 }]
        : []),
    ],
  }));
}

function lighting(): IMotionFeatureCase {
  // The wheel of the lighter is 30 percent of its depth in radius, and its pad lies on the back of the top once rolled.
  const rim: IAutoMovieMotionFrameTarget = {
    type: "offset", of: siteOf("lighter", "wheel"), transform: at(0.003, 0, 0.003, 90, { x: 0.7071068, y: 0, z: -0.7071068 }),
  };
  return workCase({
    name: "face-flick-lighter",
    props: [inHand(
      "lighter", AutoMovieArchetypeLighter.create({ location: LOCATION, id: "lighter", model: "J26" }), "right", "grip", { wheel: 60, valve: 0 },
    )],
    play: Face.strikeMatchAndSmokeCycle({
      stage: "flickLighter", hand: "right", lighter: "lighter",
      flame: {
        type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", y: { metres: -0.01 }, z: { metres: 0.1 },
        facing: { y: UP, z: { x: 1, y: 0, z: 0 } },
      },
      shield: { outMetres: 0.08, fingers: UP, palm: { x: -1, y: 0, z: 0 } }, rim, roll: -60, valveMetres: 0.003,
      pace: { raise: 0.7, roll: 0.15, press: 0.15, burn: 1, release: 0.2, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("raised", "sparked", "burning", "shut"),
      { type: "apart", a: siteAt("lighter", "flame"), b: region("mouth"), during: actingDuring("raised", "shut"), minimum: 0.09, maximum: 0.11 },
      { type: "meet", a: region("thumbPadRight"), b: siteAt("lighter", "valve"), during: actingDuring("burning", "shut") },
      goesTo("lighter", "valve", "sparked", "burning", DOWN, 0.0025),
      { type: "apart", a: region("thumbPadRight"), b: siteAt("lighter", "wheel"), during: actingAt("raised"), maximum: 0.01 },
      // The thumb goes round with the rim, 60 degrees about a wheel of 4 mm, while the lighter stays before the mouth.
      { type: "travel", point: region("thumbPadRight"), from: actingEvent("raised"), to: actingEvent("sparked"), minimum: 0.003 },
      { type: "apart", a: region("palmLeft"), b: siteAt("lighter", "flame"), during: actingAt("burning"), minimum: 0.05, maximum: 0.1 },
    ],
  });
}

function cigarette() {
  return inHand("cigarette", AutoMovieArchetypeCigarette.create({
    location: LOCATION, id: "cigarette", length: 0.084, diameter: 0.0079, filter: 0.025, mass: 0.0009,
  }), "right", "grip");
}

function breathing(): IMotionFeatureCase {
  return workCase({
    name: "face-puff",
    props: [cigarette()],
    play: Face.strikeMatchAndSmokeCycle({
      stage: "inhaleExhale", hand: "right", cigarette: "cigarette", rest: Face.SMOKING_REST, exhale: Face.EXHALE,
      pace: { raise: 0.7, lower: 0.6, breathe: 2, withdraw: 0.5 },
    }),
    promises: [
      actingOrder("puffed", "lowered", "exhaled"),
      { type: "meet", a: siteAt("cigarette", "mouth"), b: region("mouth"), during: actingAt("puffed") },
      { type: "last", from: actingEvent("puffed"), to: actingEvent("puffLeft"), minimum: 1.6 - CLOCK, maximum: 2.1 + CLOCK },
      goesTo("cigarette", "mouth", "puffed", "lowered", DOWN, 0.15),
      actingBends("head", "flexion", "lowered", Face.EXHALE.angles.head[0], "puffed"), actingShows("mouthPucker", "lowered", 0.4),
    ],
  });
}

function ashes(): IMotionFeatureCase {
  return workCase({
    name: "face-tap-ash",
    props: [BENCH, cigarette(), loose(
      "tray", AutoMovieArchetypeAshtray.create({ location: LOCATION, id: "tray", model: "harris" }), at(-0.18, TOP, 0.5),
    )],
    play: Face.strikeMatchAndSmokeCycle({
      stage: "tapAsh", ...Face.INTO_TRAY, hand: "right", cigarette: "cigarette", ashtray: "tray", over: 0.04, taps: 2,
      // On the upper side, 2 cm past the fingers toward the lit end.
      struck: { type: "offset", of: siteOf("cigarette", "grip"), transform: at(0.02, 0.0039, 0) },
      pace: { reach: 0.6, tap: 0.12, lift: 0.15, withdraw: 0.6 },
    }),
    promises: [
      actingOrder("overTray", "tap1", "tap2"),
      {
        type: "past", point: siteAt("cigarette", "flame"), of: siteAt("tray", "inside"), along: UP, minimum: 0.03, maximum: 0.05,
        during: actingAt("overTray"),
      },
      { type: "meet", a: siteAt("cigarette", "flame"), b: siteAt("tray", "inside"), on: "floor", during: actingAt("overTray", "tap2") },
      { type: "past", point: siteAt("cigarette", "mouth"), of: siteAt("cigarette", "flame"), along: UP, minimum: 0.03, during: actingAt("tap1") },
      ...["tap1", "tap2"].map((tap): IMotionFeaturePromise => ({
        type: "apart", a: region("indexPadRight"), b: siteAt("cigarette", "grip"), maximum: 0.025, during: actingAt(tap),
      })),
    ],
  });
}

/** Seconds that adding up the phases rounds away. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
const LOCATION = here();
