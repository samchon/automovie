import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanDance as Dance } from "../../../templates/performance/play/AutoMovieMotionHumanDance";
import { socialActCase } from "../internal/socialActCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMoves, actingOrder, actingPast } from "./actingCase";

const MUSIC = { bpm: 112, bars: 2 } as const;

/** Two people facing each other on a dance floor, at the height and the heading of a hold. */
const PAIR = { leader: { performer: "a", action: "act" }, follower: { performer: "b", action: "act" } } as const;

/** A dance of two, with what it promises besides the order of its beats. */
function couple(
  name: string, plays: readonly IAutoMovieMotionHumanPlay[], partner: { x: number; z: number },
  order: readonly string[], promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  const staged = socialActCase({
    name, order, performers: socialActCase.withPartner(partner.x, partner.z, 180),
    tracks: plays.map((play, index) => [index === 0 ? "a" : "b", "act", () => play]),
  });
  return { ...staged, promises: [...staged.promises, ...promises] };
}

/** The leader's left palm and the follower's right one stay together. */
function joined(from: string, to: string): IMotionFeaturePromise {
  return {
    type: "meet", a: { type: "region", region: "palmLeft" }, b: { type: "region", subject: "b", region: "palmRight" },
    during: actingDuring(from, to),
  };
}

/** Dances of one person over two bars, the figures of ballet and dances of two. None has been played yet. */
export function danceFeatures(): readonly IMotionFeatureCase[] {
  /** A dance without an opening ends with both feet where they were. */
  const closed = (["soleLeft", "soleRight"] as const).map((sole) => actingMoves(sole, "start", "end", { maximum: 0.01 }));
  return [
    actingCase("dance-party-step", Dance.partyGroove(MUSIC), [
      actingOrder("beat.1", "beat.2", "beat.8"),
      // The left foot is out on one and back on four.
      actingMoves("soleLeft", "start", "beat.1", { minimum: 0.08 }),
      actingMoves("soleLeft", "start", "beat.4", { maximum: 0.01 }),
      ...closed,
    ]),
    actingCase("dance-party-snap", Dance.partyGroove({ ...MUSIC, variant: "swaySnap" }), [
      actingPast("palmRight", "above", "abdomen", actingAt("beat.2", "beat.4")),
      ...closed,
    ]),
    actingCase("dance-head-bob", Dance.musicHeadBob({ ...MUSIC, foot: { side: "right", degrees: 15 } }), [
      actingBends("head", "flexion", "beat.1", 12),
      ...closed,
    ]),
    ...(["stepTap", "weightShift"] as const).map((variant) => actingCase(
      `dance-club-${variant}`, Dance.clubGroove({ ...MUSIC, variant }), [actingOrder("beat.1", "beat.8"), ...closed],
    )),
    ...(["crossWave", "isolation"] as const).map((variant) => actingCase(
      `dance-hip-hop-${variant}`, Dance.hipHopGroove({ ...MUSIC, bpm: 92, variant }), [
        actingOrder("beat.1", "beat.8"),
        // The right foot crosses to the left one's side.
        ...(variant === "crossWave" ? [actingPast("soleRight", "ahead", "soleLeft", actingAt("beat.1"), 0.05)] : []),
        ...closed,
      ],
    )),
    ...(["robot", "disco", "popChorus"] as const).map((variant) => actingCase(
      `dance-pop-${variant}`, Dance.popChoreo({ ...MUSIC, variant }), [
        actingOrder("beat.1", "beat.8"),
        ...(variant === "disco"
          ? [
            actingPast("indexTipRight", "above", "shoulderRight", actingAt("beat.1")),
            actingPast("indexTipRight", "left", "abdomen", actingAt("beat.2")),
          ]
          : []),
        ...closed,
      ],
    )),
    actingCase("dance-celebration", Dance.celebratoryDance({ ...MUSIC, bpm: 124, pivot: "left", hands: "fist", opening: 0.8, release: 0.8 }), [
      { type: "height", bones: ["leftFoot", "rightFoot"], minimum: 0, during: actingAt("beat.1.2", "beat.2.2") },
      actingPast("palmLeft", "above", "crown", actingAt("beat.1.2")),
      actingMoves("soleLeft", "beat.3", "beat.5", { maximum: 0.1 }),
      { type: "end", base: "standing" },
    ]),
    actingCase("dance-charleston", Dance.jazzCharleston({ ...MUSIC, bpm: 200, opening: 0.8, release: 0.8 }), [
      actingPast("soleRight", "ahead", "soleLeft", actingAt("beat.1"), 0.2),
      actingPast("soleLeft", "behind", "soleRight", actingAt("beat.3"), 0.2),
      actingPast("palmLeft", "ahead", "palmRight", actingAt("beat.1")),
    ]),
    actingCase("dance-ballet-plie", Dance.balletFundamentals({ figure: "plie", depth: "demi", lift: 0.03, prepare: 1.5, duration: 3 }), [
      actingOrder("sink", "straighten"),
      actingBends("leftLowerLeg", "flexion", "straighten", 62),
      actingMoves("soleLeft", "sink", "end", { maximum: 0.01 }),
      actingMoves("soleRight", "sink", "end", { maximum: 0.01 }),
    ]),
    actingCase("dance-ballet-releve", Dance.balletFundamentals({ figure: "releve", position: "second", lift: 0.03, prepare: 1.5, duration: 3 }), [
      { type: "travel", measure: "height", point: { type: "region", region: "crown" }, from: actingEvent("rise"), to: actingEvent("balance"), minimum: 0.04 },
      actingPast("palmLeft", "above", "crown", actingDuring("balance", "lower")),
    ]),
    actingCase("dance-ballet-pirouette", Dance.balletFundamentals({
      figure: "pirouette", turns: 2, lift: 0.03, prepare: 1.5, duration: 4,
      spotTarget: { type: "world", transform: { position: { x: 0, y: 1.6, z: 6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
    }), [
      actingOrder("load", "leave1", "whip1", "home1", "leave2", "whip2", "home2", "land"),
      // The head is on the spot as the body leaves it and before the body is back.
      ...(["whip1", "leave2", "whip2", "land"] as const).map((event) => ({
        type: "aim" as const, bone: "head" as const, at: { type: "world" as const, point: { x: 0, y: 1.6, z: 6 } }, during: actingAt(event), maximum: 25,
      })),
      actingPast("soleRight", "above", "soleLeft", actingDuring("whip1", "home2"), 0.2),
      { type: "end", base: "standing" },
    ]),
    actingCase("dance-ballet-arabesque", Dance.balletFundamentals({ figure: "arabesque", lift: 0.03, prepare: 1.5, duration: 4 }), [
      actingPast("soleRight", "behind", "abdomen", actingDuring("poise", "end"), 0.4),
      actingMoves("soleLeft", "poise", "end", { maximum: 0.01 }),
    ]),
    couple("dance-waltz", Dance.waltz({
      ...PAIR, floor: socialActCase.world(-0.045, 0, 0.23), bpm: 90, bars: 4, opening: 1, release: 0.8, figures: ["basic", "underarmTurn"],
    }), { x: -0.09, z: 0.46 }, ["beat.1", "beat.4", "beat.7", "beat.12"], [
      // Ahead on one and back in place after the box.
      actingMoves("soleLeft", "start", "beat.1", { minimum: 0.2 }),
      actingMoves("soleLeft", "start", "beat.5", { maximum: 0.1 }),
      joined("beat.1", "beat.12"),
      // The joined hands are over the follower's head while the follower turns.
      {
        type: "past", point: { type: "region", region: "palmLeft" }, of: { type: "region", subject: "b", region: "crown" },
        along: { x: 0, y: 1, z: 0 }, during: actingDuring("beat.8", "beat.11"), minimum: 0,
      },
    ]),
    couple("dance-salsa", Dance.salsa({
      ...PAIR, floor: socialActCase.world(-0.022, 0, 0.3), bpm: 170, bars: 4, opening: 1, release: 0.8, figures: ["basic", "crossbodyLead"],
    }), { x: -0.045, z: 0.6 }, ["beat.1", "beat.5", "beat.9", "beat.15"], [
      joined("beat.1", "beat.15"),
      // The two have changed ends.
      {
        type: "past", point: { type: "joint", bone: "hips" }, of: { type: "joint", subject: "b", bone: "hips" },
        along: { x: 0, y: 0, z: 1 }, during: actingAt("beat.15"), minimum: 0.2,
      },
    ]),
    couple("dance-waltz-alone", Dance.waltz({
      leader: PAIR.leader, floor: socialActCase.world(-0.045, 0, 0.23), bpm: 90, bars: 4, opening: 1, release: 0.8, figures: ["turnLeft"],
    }), { x: 2, z: 2 }, ["beat.1", "beat.12"], [{ type: "end", base: "standing" }]),
    couple("dance-slow-sway", Dance.slowDanceSway({
      first: PAIR.leader, second: PAIR.follower, floor: socialActCase.world(-0.045, 0, 0.22), bpm: 66, bars: 4,
      opening: 1.2, release: 1, holdStyle: "waistNeck", turnDegrees: 90,
    }), { x: -0.09, z: 0.44 }, ["beat.1", "beat.9", "beat.15"], [
      {
        type: "meet", a: { type: "region", region: "palmRight" }, b: { type: "region", subject: "b", region: "kidneyLeft" },
        during: actingDuring("beat.1", "beat.15"),
      },
      // They stood along +Z and stand along +X after a quarter turn to the left.
      {
        type: "past", point: { type: "joint", subject: "b", bone: "hips" }, of: { type: "joint", bone: "hips" },
        along: { x: 1, y: 0, z: 0 }, during: actingAt("end"), minimum: 0.2,
      },
    ]),
    couple("dance-slow-cheek", Dance.slowDanceSway({
      first: PAIR.leader, second: PAIR.follower, floor: socialActCase.world(-0.045, 0, 0.22), bpm: 66, bars: 2,
      opening: 1.2, release: 1, holdStyle: "closeClasp", cheekProximity: true,
    }), { x: -0.09, z: 0.44 }, ["beat.1", "beat.7"], [
      joined("beat.1", "beat.7"),
      {
        type: "meet", a: { type: "region", region: "cheekRight" }, b: { type: "region", subject: "b", region: "cheekRight" },
        during: actingDuring("beat.1", "beat.7"),
      },
      ...closed,
    ]),
  ];
}
