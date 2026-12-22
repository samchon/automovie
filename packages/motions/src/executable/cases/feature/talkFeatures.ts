import type {
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionSpeechCue,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanConversation as Talk } from "../../../templates/everyday/tasks/AutoMovieMotionHumanConversation";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { ACTING_LINE, actingCase, actingEvent, actingShows } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

const FILE = "packages/motions/src/executable/cases/feature/talkFeatures.ts";

/**
 * Speaking and listening lean toward or away from the partner and keep their
 * face while the attitude is held; a thought looks aside and resolves upward.
 * A speaker says a real line, and a listener or thinker starts on its partner's.
 */
export function talkFeatures(): readonly IMotionFeatureCase[] {
  const { SPEECH_ATTITUDES: speech, LISTEN_ATTITUDES: listen } = Talk;
  const talking = { partner: PARTNER, duration: 3 };
  const spoken = { ...talking, speech: ACTING_LINE };
  return [
    actingCase("talk-conversational", Talk.speakConversational({ ...speech.conversational, ...spoken }), [
      leans(speech.conversational.lean),
      voiced(),
    ]),
    actingCase("talk-explain", Talk.speakExplain({ ...speech.explaining, ...spoken }), [
      leans(speech.explaining.lean),
      voiced(),
    ]),
    // Its stretched mouth meets a line, which needs a mix policy no case states.
    actingCase("talk-emphatic", Talk.speakEmphatic({ ...speech.emphatic, ...talking }), [
      leans(speech.emphatic.lean),
      actingShows("browDownLeft", "talk", 0.25),
    ]),
    actingCase("talk-argue", Talk.speakArgue({ ...speech.arguing, ...spoken }), [
      leans(speech.arguing.lean),
      voiced(),
      actingShows("browDownLeft", "release", 0.5),
    ]),
    actingCase("talk-confidential", Talk.speakConfidential({ ...speech.confidential, ...spoken }), [
      leans(speech.confidential.lean),
      voiced(),
      actingShows("browDownLeft", "talk", 0.2),
    ]),
    actingCase("talk-formal", Talk.speakFormalAddress({ ...speech.formal, ...spoken }), [
      leans(speech.formal.lean),
      voiced(),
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
      ...PONDER, side: "left", hand: { side: "right", region: "chin" },
    }), [
      actingShows("eyeLookUpLeft", "think", 0.5),
      actingShows("browOuterUpLeft", "rest", 0.4),
    ]),
    actingCase("talk-ponder-temple", Talk.ponderingThink({
      ...PONDER, side: "right", hand: { side: "right", region: "templeRight" },
    }), [
      actingShows("eyeLookOutRight", "think", 0.5),
    ]),
    answeringCase("talk-answer-active", "start", Talk.activeListen({ ...listen.active, ...talking }), [
      actingShows("mouthSmileLeft", "talk", 0.15),
    ]),
    answeringCase("talk-answer-skeptical", "end", Talk.skepticalListen({ ...listen.skeptical, ...talking }), [
      actingShows("browOuterUpLeft", "talk", 0.6),
    ]),
    answeringCase("talk-answer-empathetic", "start", Talk.empatheticListen({ ...listen.empathetic, ...talking }), [
      actingShows("browInnerUp", "talk", 0.5),
    ]),
    answeringCase("talk-answer-bored", "start", Talk.boredListen({ ...listen.bored, ...talking }), [
      actingShows("eyeDroopLeft", "talk", 0.4),
    ]),
    answeringCase("talk-answer-ponder", "end", Talk.ponderingThink({
      ...PONDER, side: "left",
    }), [
      actingShows("eyeLookUpLeft", "think", 0.5),
    ]),
  ];
}

/** Authored pace, chin lift and face of a thought. */
const PONDER = {
  duration: 2.5, seekSeconds: 0.4, ahaSeconds: 0.4, restSeconds: 0.4, lift: 8, face: Talk.PONDER_FACE,
} as const;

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
    location: { file: FILE, line: 112, column: 5 },
    performers: [
      { subject: "a", body: "m-average" },
      { subject: "b", body: "m-average", at: { x: 0, y: 0, z: 1.4 }, yaw: 180 },
    ],
    speech: [{ ...ACTING_LINE, performer: "b", start: 0.5 }],
    composition: [
      AutoMovieMotionHumanChain.subject("a")
        .play({ id: "act", location: { file: FILE, line: 120, column: 28 }, ...play })
        .sync({ type: "speech", performer: "b", line: ACTING_LINE.line, anchor }),
      AutoMovieMotionHumanChain.subject("b").play({
        id: "stand",
        location: { file: FILE, line: 124, column: 9 },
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
