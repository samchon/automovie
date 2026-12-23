import type { AutoMovieHumanSide, IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanDance as Dance } from "../../../templates/performance/play/AutoMovieMotionHumanDance";
import { actPromises as See } from "../internal/actPromises";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMoves, actingOrder, actingPast, actingRises, actingSeatedCase,
} from "./actingCase";

const MUSIC = { bpm: 112, bars: 2 } as const;
const SIDES = ["left", "right"] as const;

/** A dance that its music stops is refused by the ways it could end. */
const UNSTATED: IMotionFeaturePromise = { type: "refuse", axis: "face", value: "ending: finish, close or cut" };

/** Two people facing each other on a dance floor, at the height and the heading of a hold. */
const PAIR = { leader: { performer: "a", action: "act" }, follower: { performer: "b", action: "act" } } as const;

/** Beats by their number. */
const beats = (...numbers: readonly number[]): readonly string[] => numbers.map((beat) => `beat.${beat}`);

/** One foot of a dancer comes down on each of these beats, and none at another second. */
function lands(numbers: readonly number[], until: string, subject: string = "a"): IMotionFeaturePromise {
  return {
    type: "lands", points: [See.socket(subject, "ballLeft"), See.socket(subject, "ballRight")],
    instants: beats(...numbers).map(actingEvent), during: actingDuring("start", until),
  };
}

/** The hips are farthest to one side on each of these beats, across a body that faces +Z. */
function sways(...numbers: readonly number[]): IMotionFeaturePromise {
  return {
    type: "extreme", point: { type: "joint", bone: "hips" }, along: { x: 1, y: 0, z: 0 }, which: "either",
    instants: beats(...numbers).map(actingEvent),
  };
}

/** A joint that hits on a beat is as far a quarter of a beat later as it is before the next beat. */
function stops(
  bone: IMotionFeaturePromise.IBend["bone"], axis: IMotionFeaturePromise.IBend["axis"], beat: number, range: IMotionFeaturePromise.IRange,
): IMotionFeaturePromise {
  return {
    type: "bend", bone, axis, since: actingEvent(`beat.${beat}`), during: actingDuring(`beat.${beat}.2`, `beat.${beat}.4`), ...range,
  };
}

/** The body faces the way that it began, or its back, within the lean of a dancing body. */
function faces(way: "ahead" | "back" | "left" | "right", during: IMotionFeatureCase.Span): IMotionFeaturePromise {
  const far = { ahead: { x: 0, z: 1000 }, back: { x: 0, z: -1000 }, left: { x: 1000, z: 0 }, right: { x: -1000, z: 0 } }[way];
  return { type: "aim", bone: "hips", at: { type: "world", point: { ...far, y: 1 } }, during, maximum: 25 };
}

/**
 * The floor between two dancers whose first one stands on the origin, by that one's body:
 * the tips of the toes are the length of a foot ahead of its heel, which lies behind the ankle.
 */
function between(aside: number, gapMetres: number): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional", of: socialActCase.world(0, 0, 0), axes: "of",
    x: { person: "a", shares: { hipHalfWidth: -aside } },
    z: { person: "a", shares: { footLength: 1, heel: -1 }, metres: gapMetres / 2 },
  };
}

/** A dance of two, each standing on the own side of the floor between them. */
function couple(
  name: string,
  dance: (floor: IAutoMovieMotionFrameTarget) => readonly IAutoMovieMotionHumanPlay[],
  stance: { readonly aside: number; readonly gapMetres: number; readonly body?: string },
  order: readonly string[],
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  const { aside, gapMetres, body = "m-average" } = stance;
  return socialActCase({
    name, order, seen: promises,
    performers: [
      ...socialActCase.ONE,
      {
        subject: "b", body, yaw: 180,
        spaced: { x: { shares: { hipHalfWidth: -2 * aside } }, z: { shares: { footLength: 2, heel: -2 }, metres: gapMetres } },
      },
    ],
    tracks: dance(between(aside, gapMetres)).map((play, index) => [index === 0 ? "a" : "b", "act", () => play]),
  });
}

/** The leader's left palm and the follower's right one stay together. */
function joined(from: string, to: string): IMotionFeaturePromise {
  return {
    type: "meet", a: { type: "region", region: "palmLeft" }, b: { type: "region", subject: "b", region: "palmRight" },
    during: actingDuring(from, to),
  };
}

/** The breasts and the faces of the two do not pass through each other while the couple faces +Z. */
function clear(from: string, to: string): readonly IMotionFeaturePromise[] {
  return (["sternum", "nose"] as const).map((region) => ({
    type: "past", point: { type: "region", subject: "b", region }, of: { type: "region", region },
    along: { x: 0, y: 0, z: 1 }, during: actingDuring(from, to), minimum: 0,
  }));
}

/** Dances of one person over two bars, the figures of ballet and dances of two. None has been played yet. */
export function danceFeatures(): readonly IMotionFeatureCase[] {
  /** A dance without an opening ends with both feet where they were. */
  const closed = (["soleLeft", "soleRight"] as const).map((sole) => actingMoves(sole, "start", "end", { maximum: 0.01 }));
  return [
    actingCase("dance-party-step", Dance.partyGroove(MUSIC), [
      actingOrder("beat.1", "beat.2", "beat.8"),
      lands([1, 2, 3, 4, 5, 6, 7, 8], "end"),
      // The left foot is out on one and back on four.
      actingMoves("soleLeft", "start", "beat.1", { minimum: 0.08 }),
      actingMoves("soleLeft", "start", "beat.4", { maximum: 0.01 }),
      // One arm is in the air and then the other.
      actingPast("palmLeft", "above", "shoulderLeft", actingAt("beat.1", "beat.3")),
      actingPast("palmRight", "above", "shoulderRight", actingAt("beat.2", "beat.4")),
      actingPast("shoulderRight", "above", "palmRight", actingAt("beat.1", "beat.3")),
      ...closed,
    ]),
    actingCase("dance-party-snap", Dance.partyGroove({ ...MUSIC, variant: "swaySnap" }), [
      actingPast("palmRight", "above", "abdomen", actingAt("beat.2", "beat.4")),
      sways(2, 3, 4, 5, 6, 7),
      ...closed,
    ]),
    // The routine takes four beats and the music has three.
    {
      ...actingCase("dance-party-short-music", Dance.partyGroove({ bpm: 112, bars: 1, meter: 3 }), []),
      promises: [UNSTATED],
    },
    actingCase("dance-party-stopped-finish", Dance.partyGroove({ bpm: 112, bars: 1, meter: 3, ending: "finish" }), [
      lands([1, 2, 3, 4], "end"), ...closed,
    ]),
    actingCase("dance-party-stopped-close", Dance.partyGroove({ bpm: 112, bars: 1, meter: 3, ending: "close" }), [
      actingOrder("beat.1", "beat.3"), ...closed,
    ]),
    // The left foot is still out where it stepped on one.
    actingCase("dance-party-stopped-cut", Dance.partyGroove({ bpm: 112, bars: 1, meter: 3, ending: "cut" }), [
      lands([1, 2, 3], "end"),
      actingPast("soleLeft", "left", "soleRight", actingAt("end"), 0.2),
    ]),
    actingCase("dance-head-bob", Dance.musicHeadBob({ ...MUSIC, foot: { side: "right", degrees: 15 } }), [
      actingBends("head", "flexion", "beat.1", 12),
      // The toes are up before a beat and down on it, over a heel that stays.
      { type: "swings", point: { type: "socket", socket: "toeRight" }, along: See.UP, count: 8, least: 0.02, during: actingDuring("start", "end") },
      { type: "travel", point: { type: "socket", socket: "toeRight" }, measure: "height", from: actingEvent("start"), to: actingEvent("beat.3"), maximum: 0.005 },
      { type: "travel", point: { type: "socket", socket: "heelRight" }, from: actingEvent("start"), to: actingEvent("beat.1.4"), maximum: 0.005 },
      ...closed,
    ]),
    actingSeatedCase("dance-head-bob-seated", Dance.musicHeadBob({ ...MUSIC, finger: { side: "right", degrees: 20 } }), [
      actingBends("head", "flexion", "beat.1", 12),
      actingBends("rightIndexProximal", "flexion", "beat.1.4", -20),
      actingBends("rightIndexProximal", "flexion", "beat.2", 0),
      { type: "end", base: "seated" },
    ]),
    ...(["stepTap", "weightShift"] as const).map((variant) => actingCase(
      `dance-club-${variant}`, Dance.clubGroove({ ...MUSIC, variant }), [
        actingOrder("beat.1", "beat.8"),
        // The bent arms pump against each other.
        actingPast("palmLeft", "above", "palmRight", actingAt("beat.1", "beat.3"), 0.1),
        actingPast("palmRight", "above", "palmLeft", actingAt("beat.2", "beat.4"), 0.1),
        ...(variant === "stepTap" ? [lands([1, 2, 3, 4, 5, 6, 7, 8], "end")] : [sways(2, 3, 4, 5, 6, 7)]),
        ...closed,
      ],
    )),
    actingCase("dance-hip-hop-crossWave", Dance.hipHopGroove({ ...MUSIC, bpm: 92, variant: "crossWave" }), [
      actingOrder("beat.1", "beat.8"),
      lands([1, 2, 3, 4, 5, 6, 7, 8], "end"),
      // The right foot crosses before the left one, to its other side.
      actingPast("soleRight", "ahead", "soleLeft", actingAt("beat.1"), 0.05),
      actingPast("soleRight", "left", "soleLeft", actingAt("beat.1"), 0.03),
      // The chest hits on two and stays.
      stops("chest", "flexion", 2, { maximum: -5 }),
      // A wave runs down the arm, each joint a quarter of a beat after the one before.
      actingBends("rightUpperArm", "abduction", "beat.3.2", 40),
      actingBends("rightHand", "flexion", "beat.3.4", -30),
      actingBends("rightHand", "flexion", "beat.3.2", 0),
      ...closed,
    ]),
    actingCase("dance-hip-hop-isolation", Dance.hipHopGroove({ ...MUSIC, bpm: 92, variant: "isolation" }), [
      actingOrder("beat.1", "beat.8"),
      stops("chest", "flexion", 2, { minimum: 8 }),
      stops("chest", "flexion", 3, { maximum: -8 }),
      ...closed,
    ]),
    actingCase("dance-pop-robot", Dance.popChoreo({ ...MUSIC, variant: "robot" }), [
      actingOrder("beat.1", "beat.8"),
      stops("leftUpperArm", "flexion", 1, { minimum: 50 }),
      stops("rightUpperArm", "flexion", 2, { minimum: 50 }),
      stops("head", "twist", 2, { maximum: -30 }),
      ...closed,
    ]),
    actingCase("dance-pop-disco", Dance.popChoreo({ ...MUSIC, variant: "disco" }), [
      actingOrder("beat.1", "beat.8"),
      actingPast("indexTipRight", "above", "shoulderRight", actingAt("beat.1", "beat.3")),
      actingPast("indexTipRight", "left", "abdomen", actingAt("beat.2")),
      sways(2, 3, 4, 5, 6, 7),
      ...closed,
    ]),
    actingCase("dance-pop-popChorus", Dance.popChoreo({ ...MUSIC, variant: "popChorus" }), [
      actingOrder("beat.1", "beat.8"),
      // Both hearts are held out before the breast on the offbeat after one.
      ...SIDES.map((side) => actingPast(side === "left" ? "palmLeft" : "palmRight", "ahead", "sternum", actingAt("beat.1.3", "beat.2"), 0.1)),
      ...SIDES.map((side): IMotionFeaturePromise => ({
        type: "apart", a: { type: "region", region: side === "left" ? "thumbTipLeft" : "thumbTipRight" },
        b: { type: "region", region: side === "left" ? "indexTipLeft" : "indexTipRight" }, during: actingAt("beat.1.3", "beat.2"), maximum: 0.05,
      })),
      // The victory sign stands beside the cheek.
      actingPast("indexTipRight", "above", "palmRight", actingAt("beat.3.3", "beat.4"), 0.08),
      { type: "apart", a: { type: "region", region: "palmRight" }, b: { type: "region", region: "cheekRight" }, during: actingAt("beat.3.3", "beat.4"), maximum: 0.25 },
      ...closed,
    ]),
    ...SIDES.map((pivot) => celebration(pivot)),
    actingCase("dance-charleston", Dance.jazzCharleston({ ...MUSIC, bpm: 200, opening: 0.8, release: 0.8 }), [
      actingPast("soleRight", "ahead", "soleLeft", actingAt("beat.1"), 0.2),
      actingPast("soleLeft", "behind", "soleRight", actingAt("beat.3"), 0.2),
      actingPast("palmLeft", "ahead", "palmRight", actingAt("beat.1")),
      // The foot that stands swivels on its ball: its toes point out under a kick and in between two.
      See.past(See.socket("a", "toeLeft"), See.socket("a", "heelLeft"), { x: 1, y: 0, z: 0 }, actingAt("beat.1"), 0.02),
      See.past(See.socket("a", "heelLeft"), See.socket("a", "toeLeft"), { x: 1, y: 0, z: 0 }, actingAt("beat.2"), 0.02),
      { type: "travel", point: { type: "socket", socket: "ballLeft" }, measure: "floor", from: actingEvent("start"), to: actingEvent("beat.2"), maximum: 0.01 },
      { type: "end", base: "standing" },
    ]),
    ...ballet(),
    couple("dance-waltz", (floor) => Dance.waltz({
      ...PAIR, floor, bpm: 90, bars: 4, opening: 1, release: 0.8, figures: ["basic", "underarmTurn"],
    }), { aside: 0.5, gapMetres: 0.06 }, ["beat.1", "beat.4", "beat.7", "beat.12"], [
      lands([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], "release"),
      lands([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], "release", "b"),
      // Ahead on one and back in place after the box.
      actingMoves("soleLeft", "start", "beat.1", { minimum: 0.2 }),
      actingMoves("soleLeft", "start", "beat.5", { maximum: 0.1 }),
      // Up on the balls of both feet on three and low on one.
      See.past(See.socket("a", "heelRight"), See.socket("a", "ballRight"), See.UP, actingAt("beat.3"), 0.04),
      actingRises("crown", "beat.1", "beat.3", { minimum: 0.04 }),
      joined("beat.1", "beat.12"),
      ...clear("beat.1", "beat.6"),
      // The joined hands are over the follower's head while the follower turns.
      {
        type: "past", point: { type: "region", region: "palmLeft" }, of: { type: "region", subject: "b", region: "crown" },
        along: { x: 0, y: 1, z: 0 }, during: actingDuring("beat.8", "beat.11"), minimum: 0,
      },
      // Halfway through, the follower has the back to the leader.
      { type: "aim", subject: "b", bone: "hips", at: { type: "joint", bone: "hips" }, during: actingAt("beat.9.3"), minimum: 90 },
    ]),
    couple("dance-waltz-short-follower", (floor) => Dance.waltz({
      ...PAIR, floor, bpm: 90, bars: 2, opening: 1, release: 0.8,
    }), { aside: 0.5, gapMetres: 0.06, body: "f-small" }, ["beat.1", "beat.4", "beat.6"], [
      joined("beat.1", "beat.6"), ...clear("beat.1", "beat.6"), lands([1, 2, 3, 4, 5, 6], "release", "b"),
    ]),
    couple("dance-salsa", (floor) => Dance.salsa({
      ...PAIR, floor, bpm: 170, bars: 4, opening: 1, release: 0.8, figures: ["basic", "crossbodyLead"],
    }), { aside: 0.25, gapMetres: 0.2 }, ["beat.1", "beat.5", "beat.9", "beat.15"], [
      // A step on one, two and three, in place too, and a rest on four.
      lands([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], "release"),
      lands([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], "release", "b"),
      sways(2, 3, 5, 6),
      joined("beat.1", "beat.15"),
      ...clear("beat.1", "beat.8"),
      // The two have changed ends.
      {
        type: "past", point: { type: "joint", bone: "hips" }, of: { type: "joint", subject: "b", bone: "hips" },
        along: { x: 0, y: 0, z: 1 }, during: actingAt("beat.15"), minimum: 0.2,
      },
    ]),
    // A figure takes two bars and the music has three.
    {
      ...couple("dance-salsa-short-music", (floor) => Dance.salsa({ ...PAIR, floor, bpm: 170, bars: 3, opening: 1, release: 0.8 }),
        { aside: 0.25, gapMetres: 0.2 }, ["beat.1", "beat.9"], []),
      promises: [UNSTATED],
    },
    ...(["finish", "close", "cut"] as const).map((ending) => couple(
      `dance-salsa-stopped-${ending}`,
      (floor) => Dance.salsa({ ...PAIR, floor, bpm: 170, bars: 3, opening: 1, release: 0.8, figures: ["turnLeft"], ending }),
      { aside: 0.25, gapMetres: 0.2 }, ["beat.1", "beat.9", "beat.11"], [
        ...(["a", "b"] as const).map((subject) => ending === "finish"
          ? lands([1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], "release", subject)
          : ending === "close"
            // They have turned on the way, so the foot behind has a place to close to.
            ? lands([1, 2, 3, 5, 6, 7, 9, 10, 11, 12], "end", subject)
            : lands([1, 2, 3, 5, 6, 7, 9, 10, 11], "end", subject)),
        // They keep hold of each other until the music is over.
        joined("beat.1", ending === "cut" ? "end" : "release"),
      ],
    )),
    actingCase("dance-waltz-alone", Dance.waltz({
      leader: PAIR.leader, floor: between(0.5, 0.06), bpm: 90, bars: 4, opening: 1, release: 0.8, figures: ["turnLeft"],
    })[0]!, [
      lands([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], "release"),
      // A quarter to the left in every bar, so half round after two.
      faces("left", actingAt("beat.3")), faces("back", actingAt("beat.6")), faces("ahead", actingAt("end")),
      { type: "end", base: "standing" },
    ]),
    couple("dance-slow-sway", (floor) => Dance.slowDanceSway({
      first: PAIR.leader, second: PAIR.follower, floor, bpm: 66, bars: 4, opening: 1.2, release: 1, holdStyle: "waistNeck", turnDegrees: 90,
    }), { aside: 0.5, gapMetres: 0.03 }, ["beat.1", "beat.9", "beat.15"], [
      {
        type: "meet", a: { type: "region", region: "palmRight" }, b: { type: "region", subject: "b", region: "kidneyLeft" },
        during: actingDuring("beat.1", "beat.15"),
      },
      lands([1, 3, 5, 7, 9, 11, 13, 15], "release"),
      // They stood along +Z and stand along +X after a quarter turn to the left.
      {
        type: "past", point: { type: "joint", subject: "b", bone: "hips" }, of: { type: "joint", bone: "hips" },
        along: { x: 1, y: 0, z: 0 }, during: actingAt("end"), minimum: 0.2,
      },
      { type: "apart", a: { type: "region", region: "sternum" }, b: { type: "region", subject: "b", region: "sternum" }, during: actingDuring("beat.1", "beat.15"), minimum: 0.01, maximum: 0.12 },
    ]),
    ...([["cheek", true, "cheekRight"], ["left-cheek", "left", "cheekLeft"]] as const).map(([name, cheekProximity, cheek]) =>
      couple(`dance-slow-${name}`, (floor) => Dance.slowDanceSway({
        first: PAIR.leader, second: PAIR.follower, floor, bpm: 66, bars: 2, opening: 1.2, release: 1, holdStyle: "closeClasp", cheekProximity,
      }), { aside: 0.5, gapMetres: 0.03 }, ["beat.1", "beat.7"], [
        joined("beat.1", "beat.7"),
        {
          type: "meet", a: { type: "region", region: cheek }, b: { type: "region", subject: "b", region: cheek },
          during: actingDuring("beat.1", "beat.7"),
        },
        ...closed,
      ])),
  ];
}

/** Two bars of a celebration that turns on this foot. */
function celebration(pivot: AutoMovieHumanSide): IMotionFeatureCase {
  const sole = pivot === "left" ? "soleLeft" : "soleRight";
  const first = pivot === "left" ? "left" : "right";
  return actingCase(`dance-celebration-${pivot}`, Dance.celebratoryDance({ ...MUSIC, bpm: 124, pivot, hands: "fist", opening: 0.8, release: 0.8 }), [
    { type: "height", bones: ["leftFoot", "rightFoot"], minimum: 0, during: actingAt("beat.1.2", "beat.2.2") },
    actingPast("palmLeft", "above", "crown", actingAt("beat.1.2")),
    actingMoves(sole, "beat.3", "beat.5", { maximum: 0.1 }),
    // Once round in the third and the fourth beat, toward the foot it turns on, and never back.
    faces("ahead", actingAt("beat.1", "beat.2", "beat.5", "beat.6")),
    faces("back", actingAt("beat.3.3", "beat.7.3")),
    { type: "travel", point: { type: "joint", bone: "hips" }, from: actingEvent("beat.3"), to: actingEvent("beat.4.2"), maximum: 0.4 },
    faces(first, { type: "at", instants: [{ type: "share", from: actingEvent("beat.3"), to: actingEvent("beat.3.3"), share: 0.5 }] }),
    faces("ahead", actingDuring("beat.8.2", "end")),
    { type: "end", base: "standing" },
  ]);
}

/** The figures of ballet, each on a working right leg but one. */
function ballet(): readonly IMotionFeatureCase[] {
  const spot: IMotionFeaturePoint = { type: "world", point: { x: 0, y: 1.6, z: 6 } };
  /** The knees open over the toes: on the floor, the knee lies on the line of its own foot. */
  const over = SIDES.map((side): IMotionFeaturePromise => See.past(
    { type: "joint", bone: side === "left" ? "leftLowerLeg" : "rightLowerLeg" }, See.socket("a", side === "left" ? "heelLeft" : "heelRight"),
    { x: side === "left" ? 1 : -1, y: 0, z: 0 }, actingAt("straighten"), 0.08,
  ));
  const pirouette = (side: AutoMovieHumanSide, turns: number): IAutoMovieMotionHumanPlay => Dance.balletFundamentals({
    figure: "pirouette", side, turns, lift: 0.03, prepare: 1.5, duration: 4,
    spotTarget: { type: "world", transform: { position: { x: 0, y: 1.6, z: 6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
  });
  return [
    actingCase("dance-ballet-plie", Dance.balletFundamentals({ figure: "plie", depth: "demi", lift: 0.03, prepare: 1.5, duration: 3 }), [
      actingOrder("sink", "straighten"),
      actingBends("leftLowerLeg", "flexion", "straighten", 62),
      actingMoves("soleLeft", "sink", "end", { maximum: 0.01 }),
      actingMoves("soleRight", "sink", "end", { maximum: 0.01 }),
      // Heel to heel, turned out, and both down through the bend.
      { type: "apart", a: { type: "socket", socket: "heelLeft" }, b: { type: "socket", socket: "heelRight" }, during: actingDuring("sink", "end"), maximum: 1, per: { measures: ["footBreadth"] } },
      See.past(See.socket("a", "toeLeft"), See.socket("a", "heelLeft"), { x: 1, y: 0, z: 0 }, actingDuring("sink", "end"), 0.1),
      See.past(See.socket("a", "toeRight"), See.socket("a", "heelRight"), { x: -1, y: 0, z: 0 }, actingDuring("sink", "end"), 0.1),
      ...over,
      actingRises("crown", "sink", "straighten", { maximum: -0.06 }),
    ]),
    actingCase("dance-ballet-grand-plie", Dance.balletFundamentals({ figure: "plie", depth: "grand", position: "second", lift: 0.03, prepare: 1.5, duration: 4 }), [
      ...over,
      actingRises("crown", "sink", "straighten", { maximum: -0.25 }),
      actingRises("crown", "sink", "end", { minimum: -0.02, maximum: 0.02 }),
    ]),
    actingCase("dance-ballet-releve", Dance.balletFundamentals({ figure: "releve", position: "second", lift: 0.03, prepare: 1.5, duration: 3 }), [
      { type: "travel", measure: "height", point: { type: "region", region: "crown" }, from: actingEvent("rise"), to: actingEvent("balance"), minimum: 0.04 },
      actingPast("palmLeft", "above", "crown", actingDuring("balance", "lower")),
      ...SIDES.map((side) => See.past(
        See.socket("a", side === "left" ? "heelLeft" : "heelRight"), See.socket("a", side === "left" ? "ballLeft" : "ballRight"),
        See.UP, actingDuring("balance", "lower"), 0.05,
      )),
    ]),
    actingCase("dance-ballet-pirouette", pirouette("right", 2), [
      actingOrder("load", "leave1", "whip1", "home1", "leave2", "whip2", "home2", "land"),
      // The head is on the spot as the body leaves it and before the body is back.
      ...(["whip1", "leave2", "whip2", "land"] as const).map((event) => ({
        type: "aim" as const, bone: "head" as const, at: spot, during: actingAt(event), maximum: 25,
      })),
      // The body turns toward the working leg.
      faces("right", actingAt("whip1", "whip2")), faces("left", actingAt("home1", "home2")),
      actingPast("soleRight", "above", "soleLeft", actingDuring("whip1", "home2"), 0.2),
      { type: "end", base: "standing" },
    ]),
    actingCase("dance-ballet-pirouette-left", pirouette("left", 1), [
      faces("left", actingAt("whip1")), faces("right", actingAt("home1")), faces("ahead", actingDuring("land", "end")),
      actingPast("soleLeft", "above", "soleRight", actingDuring("whip1", "home1"), 0.2),
      { type: "end", base: "standing" },
    ]),
    actingCase("dance-ballet-arabesque", Dance.balletFundamentals({ figure: "arabesque", lift: 0.03, prepare: 1.5, duration: 4 }), [
      actingPast("soleRight", "behind", "abdomen", actingDuring("poise", "end"), 0.4),
      // The leg is up behind by the degrees asked, over a standing leg that is straight and upright.
      {
        type: "past", point: { type: "joint", bone: "rightFoot" }, of: { type: "joint", bone: "rightUpperLeg" }, along: { x: 0, y: -1, z: 0 },
        as: "share", during: actingDuring("poise", "end"), minimum: Math.cos(80 * Math.PI / 180), maximum: Math.cos(70 * Math.PI / 180),
      },
      { type: "bend", bone: "leftLowerLeg", axis: "flexion", during: actingDuring("poise", "end"), maximum: 10 },
      actingPast("crown", "above", "abdomen", actingDuring("poise", "end"), 0.4),
      actingMoves("soleLeft", "poise", "end", { maximum: 0.01 }),
    ]),
  ];
}
