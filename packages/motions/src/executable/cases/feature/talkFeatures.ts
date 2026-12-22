import type { IAutoMovieMotionSpeechLine } from "@automovie/interface";

import { AutoMovieMotionHumanConversation as Talk } from "../../../templates/everyday/tasks/AutoMovieMotionHumanConversation";
import { actingCase, actingEvent, actingShows } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Speaking and listening lean toward or away from the partner and keep their
 * face while the attitude is held; a thought looks aside and resolves upward.
 */
export function talkFeatures(): readonly IMotionFeatureCase[] {
  const { SPEECH_ATTITUDES: speech, LISTEN_ATTITUDES: listen } = Talk;
  const talking = { partner: PARTNER, duration: 3 };
  return [
    actingCase("talk-conversational", Talk.speakConversational({ ...speech.conversational, ...talking }), [
      leans(speech.conversational.lean),
    ]),
    actingCase("talk-explain", Talk.speakExplain({ ...speech.explaining, ...talking }), [
      leans(speech.explaining.lean),
    ]),
    actingCase("talk-emphatic", Talk.speakEmphatic({ ...speech.emphatic, ...talking }), [
      leans(speech.emphatic.lean),
      actingShows("browDownLeft", "talk", 0.25),
    ]),
    actingCase("talk-argue", Talk.speakArgue({ ...speech.arguing, ...talking }), [
      leans(speech.arguing.lean),
      actingShows("browDownLeft", "release", 0.5),
    ]),
    actingCase("talk-confidential", Talk.speakConfidential({ ...speech.confidential, ...talking }), [
      leans(speech.confidential.lean),
      actingShows("browDownLeft", "talk", 0.2),
    ]),
    actingCase("talk-formal", Talk.speakFormalAddress({ ...speech.formal, ...talking }), [
      leans(speech.formal.lean),
    ]),
    actingCase("talk-spoken", Talk.speakConversational({ ...speech.conversational, ...talking, speech: LINE }), [
      { type: "show", channel: "jawOpen", minimum: 0.05, during: { type: "between", from: actingEvent("talk"), to: actingEvent("release") } },
    ]),
    actingCase("talk-listen-active", Talk.activeListen({ ...listen.active, ...talking }), [
      leans(listen.active.lean),
      actingShows("mouthSmileLeft", "talk", 0.15),
    ]),
    actingCase("talk-listen-skeptical", Talk.skepticalListen({ ...listen.skeptical, ...talking }), [
      leans(listen.skeptical.lean),
      actingShows("browOuterUpLeft", "talk", 0.6),
    ]),
    actingCase("talk-listen-empathetic", Talk.empatheticListen({ ...listen.empathetic, ...talking }), [
      actingShows("browInnerUp", "talk", 0.5),
    ]),
    actingCase("talk-listen-bored", Talk.boredListen({ ...listen.bored, ...talking }), [
      actingShows("eyeDroopLeft", "talk", 0.4),
    ]),
    actingCase("talk-listen-bored-propped", Talk.boredListen({ ...listen.boredPropped, ...talking }), [
      actingShows("eyeDroopLeft", "talk", 0.4),
    ]),
    actingCase("talk-ponder-chin", Talk.ponderingThink({
      duration: 2.5, ease: 0.4, side: "left", lift: 8, hand: { side: "right", region: "chin" },
    }), [
      actingShows("eyeLookUpLeft", "think", 0.5),
      actingShows("browOuterUpLeft", "rest", 0.4),
    ]),
    actingCase("talk-ponder-temple", Talk.ponderingThink({
      duration: 2.5, ease: 0.4, side: "right", lift: 8, hand: { side: "right", region: "templeRight" },
    }), [
      actingShows("eyeLookOutRight", "think", 0.5),
    ]),
  ];
}

/** The partner two steps ahead at eye height. */
const PARTNER = {
  type: "world",
  transform: { position: { x: 0, y: 1.6, z: 1.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const;

/** A short greeting whose mouth opens wide in the middle. */
const LINE: IAutoMovieMotionSpeechLine = {
  line: "greeting",
  fps: 30,
  ranges: [
    { startFrame: 0, endFrame: 8, viseme: "sil" },
    { startFrame: 8, endFrame: 30, viseme: "aa" },
    { startFrame: 30, endFrame: 45, viseme: "sil" },
  ],
  words: [{ text: "hello", startFrame: 8, endFrame: 30, stress: { frame: 14, strength: 0.8 } }],
  phrases: [],
};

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
