import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionSpeechCue,
} from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanLook } from "../../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanConversation as Talk } from "../../../templates/everyday/tasks/AutoMovieMotionHumanConversation";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import {
  ACTING_LINE, actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingShows,
} from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Each way to talk or to listen shows its own attitude from its name, a partner and a
 * time alone: the chest leans, the head nods and tilts, the forearms beat, a hand comes
 * to the face and the head stays on the partner. A longer talk has more nods. A thought
 * looks aside and resolves upward. A speaker says a real line, and a listener or thinker
 * starts on its partner's.
 */
export function talkFeatures(): readonly IMotionFeatureCase[] {
  const talking = { partner: PARTNER, duration: 3 };
  const spoken = { ...talking, speech: ACTING_LINE };
  return [
    ...turns(),
    actingCase("talk-conversational", Talk.speakConversational(spoken), [
      watches(), leans(2), voiced(), ...repeats("head", 4, 2), ...repeats("rightLowerArm", 18, 2), stays("leftLowerArm"),
    ]),
    // Three times as long, it has three times as many nods.
    actingCase("talk-conversational-long", Talk.speakConversational({ ...spoken, duration: 9 }), repeats("head", 4, 6)),
    actingCase("talk-explain", Talk.speakExplain(spoken), [
      watches(), leans(3), voiced(), ...repeats("leftLowerArm", 25, 4), ...repeats("rightLowerArm", 25, 4),
    ]),
    // Its stretched mouth meets a line, which needs a mix policy no case states.
    actingCase("talk-emphatic", Talk.speakEmphatic(talking), [
      watches(), leans(8), actingShows("browDownLeft", "talk", 0.25), ...repeats("head", 7, 4), ...repeats("rightLowerArm", 30, 4),
    ]),
    actingCase("talk-argue", Talk.speakArgue(spoken), [
      watches(), leans(10), voiced(), actingShows("browDownLeft", "release", 0.5),
      ...repeats("head", 8, 5), ...repeats("leftLowerArm", 32, 5), ...repeats("rightLowerArm", 32, 5),
    ]),
    actingCase("talk-confidential", Talk.speakConfidential(spoken), [
      watches(), leans(9), voiced(), actingShows("browDownLeft", "talk", 0.2), stays("rightLowerArm", "talk"),
      actingApart("palmRight", "cheekRight", TALKS, { maximum: NEAR }),
    ]),
    // The author shields the mouth with the other hand.
    actingCase("talk-confidential-left", Talk.speakConfidential({ ...spoken, hand: { side: "left", region: "cheekLeft" } }), [
      leans(9), actingApart("palmLeft", "cheekLeft", TALKS, { maximum: NEAR }),
      actingApart("palmRight", "cheekRight", TALKS, { minimum: 0.3 }),
    ]),
    actingCase("talk-formal", Talk.speakFormalAddress(spoken), [
      watches(), leans(-1), voiced(), ...repeats("leftLowerArm", 15, 3), ...repeats("rightLowerArm", 15, 3),
    ]),
    // The author's own parts take the place of the same parts, and none of the rest.
    actingCase("talk-own-parts", Talk.speakArgue({ ...talking, lean: 4, beat: null, nod: { degrees: 5, count: 1 } }), [
      leans(4), actingShows("browDownLeft", "talk", 0.5), ...repeats("head", 5, 1), stays("leftLowerArm"), stays("rightLowerArm"),
    ]),
    actingCase("talk-listen-active", Talk.activeListen(talking), [
      watches(), leans(6), actingShows("mouthSmileLeft", "talk", 0.15), ...repeats("head", 6, 3),
    ]),
    actingCase("talk-listen-skeptical", Talk.skepticalListen(talking), [
      leans(-4), actingShows("browOuterUpLeft", "talk", 0.6), tilts("right", 10), ...repeats("head", 5, 1),
    ]),
    actingCase("talk-listen-empathetic", Talk.empatheticListen(talking), [
      leans(4), actingShows("browInnerUp", "talk", 0.5), tilts("left", 8), ...repeats("head", 4, 3),
    ]),
    actingCase("talk-listen-bored", Talk.boredListen(talking), [
      leans(8), actingShows("eyeDroopLeft", "talk", 0.4), tilts("right", 8), stays("rightLowerArm"),
    ]),
    ...(["right", "left"] as const).map((propped) => actingCase(
      `talk-listen-bored-propped${propped === "left" ? "-left" : ""}`, Talk.boredListen({ ...talking, propped }), [
        leans(14), actingShows("eyeDroopLeft", "talk", 0.4), tilts(propped, 10),
        actingApart(sided("palm", propped), "chin", TALKS, { maximum: NEAR }),
      ],
    )),
    actingCase("talk-ponder-chin", Talk.ponderingThink({
      duration: 2.5, side: "left", hand: { side: "right", region: "chin" },
    }), [
      actingShows("eyeLookUpLeft", "think", 0.5),
      actingShows("browOuterUpLeft", "rest", 0.4),
      actingMeets("indexTipRight", "chin", actingAt("think", "aha")),
      actingBends("head", "flexion", "rest", -8, "aha"),
    ]),
    actingCase("talk-ponder-temple", Talk.ponderingThink({
      duration: 2.5, side: "right", hand: { side: "right", region: "templeRight" },
    }), [
      actingShows("eyeLookOutRight", "think", 0.5),
      actingMeets("indexTipRight", "templeRight", actingAt("think", "aha")),
    ]),
    answeringCase("talk-answer-active", "start", Talk.activeListen(talking), [
      actingShows("mouthSmileLeft", "talk", 0.15),
    ]),
    answeringCase("talk-answer-skeptical", "end", Talk.skepticalListen(talking), [
      actingShows("browOuterUpLeft", "talk", 0.6),
    ]),
    answeringCase("talk-answer-empathetic", "start", Talk.empatheticListen(talking), [
      actingShows("browInnerUp", "talk", 0.5),
    ]),
    answeringCase("talk-answer-bored", "start", Talk.boredListen(talking), [
      actingShows("eyeDroopLeft", "talk", 0.4),
    ]),
    answeringCase("talk-answer-ponder", "end", Talk.ponderingThink({ duration: 2.5, side: "left" }), [
      actingShows("eyeLookUpLeft", "think", 0.5),
    ]),
  ];
}

/** Everybody's eyes are on the right face a quarter of a second into each turn. */
function turns(): readonly IMotionFeatureCase[] {
  const eyes = (subject: string, on: string, start: number): readonly IMotionFeaturePromise[] =>
    (["leftEye", "rightEye"] as const).map((bone) => ({
      type: "aim", subject, bone, at: { type: "region", subject: on, region: "face" },
      maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
      during: { type: "at", instants: [{ type: "after", of: { type: "film", bound: "start" }, seconds: start + 0.25 }] },
    }));
  const stands = (subject: string) => AutoMovieMotionHumanChain.subject(subject).play({
    id: "stand", location: here(), ...AutoMovieMotionHumanEveryday.stand({ hold: 6 }),
  });
  const habit = AutoMovieMotionHumanLook.CONVERSATION;
  const [a, b, c] = [
    { subject: "a", body: "m-average" },
    { subject: "b", body: "f-average", at: { x: 0.7, y: 0, z: 1.2 }, yaw: 210 },
    { subject: "c", body: "m-average", at: { x: -0.7, y: 0, z: 1.2 }, yaw: 150 },
  ] as const;
  const pair = [{ speaker: "a", start: 0.5, end: 2.5 }, { speaker: "b", start: 3, end: 5 }];
  const group = [
    { speaker: "a", addressee: "b", start: 0.5, end: 2 }, { speaker: "a", addressee: "c", start: 2.25, end: 3.5 },
    { speaker: "b", addressee: "c", start: 4, end: 5.5 },
  ];
  return [
    {
      name: "talk-gaze-pair", location: here(), performers: [a, b],
      gazes: [
        Talk.gaze({ subject: "a", partner: "b", habit, turns: pair }), Talk.gaze({ subject: "b", partner: "a", habit, turns: pair }),
      ],
      composition: [stands("a"), stands("b")],
      promises: pair.flatMap(({ start }) => [...eyes("a", "b", start), ...eyes("b", "a", start)]),
    },
    {
      name: "talk-gaze-group", location: here(), performers: [a, b, c],
      gazes: ["a", "b", "c"].map((subject) => Talk.groupGaze({ subject, habit, turns: group })),
      composition: [stands("a"), stands("b"), stands("c")],
      // The speaker looks at whom the turn is for, and the other two at the speaker.
      promises: group.flatMap(({ speaker, addressee, start }) =>
        ["a", "b", "c"].flatMap((subject) => eyes(subject, subject === speaker ? addressee : speaker, start))),
    },
  ];
}

/** While the attitude is held. */
const TALKS: IMotionFeatureCase.IBetween = actingDuring("talk", "release");

/** Metres a hand held to the face may stand off the place it covers. */
const NEAR = 0.06;

/** The head stays on the partner, but for its nods. */
function watches(): IMotionFeaturePromise {
  return { type: "aim", bone: "head", at: { type: "world", point: PARTNER.transform.position }, maximum: 20, during: TALKS };
}

/** A joint goes to these degrees and comes back so many times while the attitude is held. */
function repeats(bone: AutoMovieHumanoidBone, degrees: number, count: number): readonly IMotionFeaturePromise[] {
  return Array.from({ length: count }, (_, i) => i).flatMap((i) => [turned(bone, degrees, i + 0.5, count), turned(bone, 0, i + 1, count)]);
}

function turned(bone: AutoMovieHumanoidBone, degrees: number, turn: number, count: number): IMotionFeaturePromise {
  return {
    type: "bend", bone, axis: "flexion", since: TALKS.from, minimum: degrees - 0.5, maximum: degrees + 0.5,
    during: { type: "at", instants: [{ type: "share", from: TALKS.from, to: TALKS.to, share: turn / count }] },
  };
}

/** A forearm keeps still while the attitude is held. */
function stays(bone: AutoMovieHumanoidBone, since: string = "start"): IMotionFeaturePromise {
  return { type: "bend", bone, axis: "flexion", since: actingEvent(since), minimum: -1, maximum: 1, during: TALKS };
}

/** The crown is over to one side of the chin by at least half the tilt. */
function tilts(side: AutoMovieHumanSide, degrees: number): IMotionFeaturePromise {
  return {
    type: "past", point: { type: "region", region: "crown" }, of: { type: "region", region: "chin" },
    along: { x: side === "left" ? 1 : -1, y: 0, z: 0 }, as: "share", minimum: Math.sin((degrees * Math.PI) / 360),
    during: actingAt("talk", "release"),
  };
}

/**
 * The partner says a line, and the performer's act starts on a bound of it, so
 * the answer follows the words and no second is counted.
 */
function answeringCase(
  name: string,
  anchor: IAutoMovieMotionSpeechCue["anchor"],
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 1.4 }, yaw: 180 },
    ],
    speech: [{ ...ACTING_LINE, performer: "b", start: 0.5 }],
    composition: [
      AutoMovieMotionHumanChain.subject("a")
        .play({ id: "act", location: here(), ...play })
        .sync({ type: "speech", performer: "b", line: ACTING_LINE.line, anchor }),
      AutoMovieMotionHumanChain.subject("b").play({
        id: "stand",
        location: here(),
        ...AutoMovieMotionHumanEveryday.stand({ hold: 10 }),
      }),
    ],
    promises,
  };
}

/** The partner two steps ahead at eye height. */
const PARTNER = {
  type: "world",
  transform: { position: { x: 0, y: 1.6, z: 1.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const;

/** The mouth opens on the line while the attitude is talking. */
function voiced(): IMotionFeaturePromise {
  return {
    type: "show",
    channel: "jawOpen",
    minimum: 0.05,
    during: { type: "between", from: actingEvent("talk"), to: actingEvent("release") },
  };
}

/** The chest has bent from the entered attitude by the lean while talking. */
function leans(degrees: number): IMotionFeaturePromise {
  return {
    type: "bend",
    bone: "chest",
    axis: "flexion",
    since: { type: "film", bound: "start" },
    during: { type: "at", instants: [actingEvent("talk")] },
    minimum: degrees - 0.5,
    maximum: degrees + 0.5,
  };
}
