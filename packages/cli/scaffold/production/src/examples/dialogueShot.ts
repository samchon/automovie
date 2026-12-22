import { AutoMoviePerformanceBuilder } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPlayChange,
  IAutoMovieMotionSpeechCue,
  IAutoMovieSequence,
  IAutoMovieShotRegion,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanConversation,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFacial,
  AutoMovieMotionHumanGestureTemplates,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanSecondary,
} from "@automovie/motions";

import { adult } from "./adult";

const location: IAutoMovieCompilerLocation = {
  file: "src/examples/dialogueShot.ts",
  line: 71,
  column: 1,
};

/** The two turns in film seconds, as long as the recorded lines. */
const TURNS = [
  { speaker: "ana", start: 0.5, end: 1.5, anchor: "ask" },
  { speaker: "ben", start: 1.9, end: 2.9, anchor: "answer" },
] as const;

/** Head, brows, breath and blinks led by the performer's own line. */
const TALKING: readonly IAutoMovieMotionHumanLayer.IInput[] = [
  AutoMovieMotionHumanSecondary.breath(),
  { type: "eyes", blinkRate: 18, fixationScan: "faceTriangle" },
  {
    type: "speechCadence",
    headScale: 4,
    browScale: 0.3,
    breathCoupling: true,
    pauseBlinks: 0.6,
  },
];

/** The accent on "go", which both people answer. */
const ACCENT: IAutoMovieMotionSpeechCue = {
  type: "speech",
  performer: "ana",
  line: "ask",
  anchor: "stress",
};

/** Both forearms rise with the question and sink with its chin. */
const OPENING: NonNullable<IAutoMovieMotionHumanPlayChange["posture"]> = {
  angles: { leftLowerArm: [30, 0, 0], rightLowerArm: [35, 0, 0] },
  start: "start",
  end: "end",
  rise: { start: "start", end: "strokeStart" },
  fall: { start: "retract", end: "end" },
};

/**
 * Two people talk in one fixed side shot, as a film ready for the compiler.
 *
 * The visemes, words and phrases are those of a dialogue timeline, 30 frames a
 * second. Every gesture and face waits for a cue in a line, so it moves with the
 * line.
 */
export function dialogueShot(): IAutoMovieSequence {
  const stage = new AutoMoviePerformanceBuilder({ id: "dialogue", location });
  stage.actor("ana", adult("ana"), {
    facing: "ben",
    seed: "dialogue-ana",
    layers: TALKING,
    actions: AutoMovieMotionHumanChain.subject("ana", location)
      .play(AutoMovieMotionHumanEveryday.stand({ hold: 5 }))
      .over((track) =>
        track
          .play(
            AutoMovieMotionHumanChain.modify(
              AutoMovieMotionHumanGestureTemplates.chinLift({
                lift: { head: 6, neck: 3 },
                approach: 0.3,
                hold: 0.2,
                retract: 0.4,
              }),
              { posture: OPENING },
            ),
          )
          .sync(ACCENT, "strokeStart"),
      )
      .over((track) =>
        track
          .play(
            AutoMovieMotionHumanFacial.joy(
              AutoMovieMotionHumanFacial.JOY.polite,
            ),
          )
          .sync({
            type: "speech",
            performer: "ben",
            line: "answer",
            anchor: "start",
          }),
      ).actions,
  });
  stage.actor("ben", adult("ben"), {
    at: { x: 0, y: 0, z: 1.2 },
    facing: "ana",
    seed: "dialogue-ben",
    layers: TALKING,
    actions: AutoMovieMotionHumanChain.subject("ben", location)
      .play(AutoMovieMotionHumanEveryday.stand({ hold: 5 }))
      .over((track) =>
        track
          .play(
            AutoMovieMotionHumanGestureTemplates.nod(
              AutoMovieMotionHumanGestureTemplates.NODS.quickAcknowledge,
            ),
          )
          .sync(ACCENT),
      ).actions,
  });

  stage.speech({
    performer: "ana",
    line: "ask",
    start: TURNS[0].start,
    fps: 30,
    ranges: [
      { startFrame: 0, endFrame: 4, viseme: "CH" },
      { startFrame: 4, endFrame: 9, viseme: "aa" },
      { startFrame: 9, endFrame: 12, viseme: "nn" },
      { startFrame: 12, endFrame: 15, viseme: "U" },
      { startFrame: 15, endFrame: 19, viseme: "I" },
      { startFrame: 19, endFrame: 22, viseme: "kk" },
      { startFrame: 22, endFrame: 30, viseme: "O" },
    ],
    words: [
      { text: "Shall", startFrame: 0, endFrame: 12 },
      { text: "we", startFrame: 12, endFrame: 19 },
      {
        text: "go?",
        startFrame: 19,
        endFrame: 30,
        stress: { frame: 25, strength: 0.8 },
      },
    ],
    phrases: [{ startFrame: 0, endFrame: 30, ending: "rising" }],
  });
  stage.speech({
    performer: "ben",
    line: "answer",
    start: TURNS[1].start,
    fps: 30,
    ranges: [
      { startFrame: 0, endFrame: 2, viseme: "I" },
      { startFrame: 2, endFrame: 7, viseme: "E" },
      { startFrame: 7, endFrame: 12, viseme: "SS" },
      { startFrame: 12, endFrame: 15, viseme: "sil" },
      { startFrame: 15, endFrame: 18, viseme: "nn" },
      { startFrame: 18, endFrame: 24, viseme: "E" },
      { startFrame: 24, endFrame: 30, viseme: "SS" },
    ],
    words: [
      { text: "Yes,", startFrame: 0, endFrame: 12 },
      {
        text: "let's.",
        startFrame: 15,
        endFrame: 30,
        stress: { frame: 21, strength: 0.7 },
      },
    ],
    phrases: [
      { startFrame: 0, endFrame: 12, ending: "level" },
      { startFrame: 15, endFrame: 30, ending: "falling" },
    ],
  });
  stage.gaze(
    AutoMovieMotionHumanConversation.gaze({
      subject: "ana",
      partner: "ben",
      habit: AutoMovieMotionHumanLook.CONVERSATION,
      turns: TURNS,
    }),
  );
  stage.gaze(
    AutoMovieMotionHumanConversation.gaze({
      subject: "ben",
      partner: "ana",
      habit: AutoMovieMotionHumanLook.CONVERSATION,
      turns: TURNS,
    }),
  );

  return {
    type: "sequence",
    id: "dialogue",
    location,
    name: "Dialogue",
    rate: { numerator: 24, denominator: 1 },
    entries: [
      {
        type: "play",
        id: "twoShot",
        location,
        playbackRate: 1,
        trim: null,
        transition: null,
        shot: {
          type: "shot",
          id: "twoShot",
          location,
          name: "Two shot",
          scene: {
            type: "scene",
            id: "dialogue",
            location,
            name: null,
            performance: stage.build(),
          },
          source: {
            start: { type: "second", seconds: 0, location },
            end: { type: "second", seconds: 4.5, location },
          },
          subjects: [framed("ana"), framed("ben")],
          placement: {
            type: "fixed",
            location,
            frame: {
              position: { x: 3.2, y: 1.45, z: 0.6 },
              rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
            },
          },
          solve: { type: "track", location },
          lens: {
            location,
            focalLength: 35,
            sensorWidth: 36,
            sensorHeight: 20.25,
            shiftX: 0,
            shiftY: 0,
            near: 0.1,
            far: 100,
          },
          focus: { type: "distance", location, metres: 3.2 },
          exposure: {
            location,
            aperture: 4,
            shutter: 1 / 48,
            iso: 400,
            circleOfConfusion: 0.03,
          },
          clearance: { type: "refuse", radius: 0.1, location },
          lightSet: null,
        },
      },
    ],
  };
}

/** The head of a person, which must stay inside the picture. */
function framed(performer: string): IAutoMovieShotRegion {
  return {
    id: performer,
    location,
    performer,
    joints: ["head"],
    hard: { location, left: 0.05, right: 0.95, top: 0.03, bottom: 0.97 },
    dead: null,
  };
}
