import {
  AutoMovieArchetypeCello,
  AutoMovieArchetypeDjDeck,
  AutoMovieArchetypeDrumKit,
  AutoMovieArchetypeGuitar,
  AutoMovieArchetypeInstrument,
  AutoMovieArchetypeMicrophone,
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeWindInstrument,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanMusic as Music } from "../../../templates/performance/music/AutoMovieMotionHumanMusic";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { gripsOn, region, siteAt, workCase } from "./workCase";

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/ensembleFeatures.ts", line: 20, column: 7,
};

const CHAIR = socialActCase.fixture(
  "chair",
  AutoMovieArchetypeSeat.create({ location: LOCATION, kind: "dining", mass: 5 }, 1),
  socialActCase.at(0, 0, 0),
);

/** Sit down on a seat behind the performer. */
const seated = (carrier: string): IAutoMovieMotionHumanPlay => AutoMovieMotionHumanEveryday.sit({
  descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier, point: "seat" },
});

const stick = (id: string) => AutoMovieArchetypeInstrument.createDrumstick({
  location: LOCATION, id, bead: 0.009, grip: 0.105, shaftFraction: 0.8, neckRatio: 0.55, mass: 0.05,
});

const MUSIC = { opening: 1.2, release: 1 } as const;

/** Passages for guitar, drums, winds, cello, voice and turntables. None has been played yet. */
export function ensembleFeatures(): readonly IMotionFeatureCase[] {
  const end = "release";
  return [
    ...(["strum", "fingerpick"] as const).map((style) => workCase({
      name: `ensemble-guitar-${style}`,
      props: [CHAIR, socialActCase.loose(
        "guitar",
        AutoMovieArchetypeGuitar.create({
          location: LOCATION, id: "guitar", bodyLength: 0.508, bodyWidth: 0.397, bodyDepth: 0.124, mass: 1.93,
          neckThickness: 0.022, head: 0.19, headWidthRatio: 1.6,
        }, 1),
        socialActCase.at(-0.1, 0.72, 0.22, 90, { x: 1, y: 0, z: 0 }),
      )],
      before: [seated("chair")],
      play: Music.playGuitar({
        ...MUSIC, guitar: "guitar", stance: "seated", style, bpm: 90, bars: 2, neckDepth: 0.03,
        chordChanges: [{ beat: 1, fret: 0, shape: "open" }, { beat: 5, fret: 5, shape: "barre" }],
      }),
      promises: [
        actingOrder("beat.1", "beat.5", "beat.8"),
        // The hand has gone up the neck to the fifth fret.
        {
          type: "meet", a: region("indexTipLeft"), b: siteAt("guitar", "fret5"), during: actingAt("beat.5"), within: 0.05,
        },
      ],
    })),
    workCase({
      name: "ensemble-drums-rock",
      props: [
        socialActCase.fixture(
          "kit",
          AutoMovieArchetypeDrumKit.create({ location: LOCATION, id: "kit", ...AutoMovieArchetypeDrumKit.REFERENCE }),
          socialActCase.at(0, 0, 0),
        ),
        socialActCase.inHand("left", stick("left"), "left", "grip"),
        socialActCase.inHand("right", stick("right"), "right", "grip"),
      ],
      before: [seated("kit")],
      play: Music.playDrumKit({
        ...MUSIC, kit: "kit", leftStick: "left", rightStick: "right", groove: "rockBeat", bpm: 100, bars: 2,
        crashOnBeatOne: true, raise: { left: 0.12, right: 0.2 }, pedals: { kick: 10, hiHat: 10 },
      }),
      promises: [
        actingOrder("beat.1", "beat.2", "beat.8"),
        { type: "meet", a: siteAt("right", "face"), b: siteAt("kit", "crashCymbal"), during: actingAt("beat.1") },
        { type: "meet", a: siteAt("right", "face"), b: siteAt("kit", "hiHat"), during: actingAt("beat.2", "beat.3") },
        { type: "meet", a: siteAt("left", "face"), b: siteAt("kit", "snare"), during: actingAt("beat.2", "beat.4") },
      ],
    }),
    ...([
      ["flute", "embouchure", 25], ["saxophone", "mouthpiece", 25], ["trumpet", "mouthpiece", 0.014],
    ] as const).map(([kind, mouthpiece, press]) => workCase({
      name: `ensemble-wind-${kind}`,
      props: [socialActCase.inHand(
        "horn",
        AutoMovieArchetypeWindInstrument.create({
          location: LOCATION, id: "horn", kind, ...AutoMovieArchetypeWindInstrument.REFERENCE[kind],
        }),
        "left", kind === "trumpet" ? "leftGrip" : kind === "flute" ? "leftKeyRow" : "leftKeys",
      )],
      play: Music.playWindInstrument({
        ...MUSIC, prop: "horn", instrumentKind: kind, bpm: 96, phraseBars: [1, 1], intensity: "expressive",
        fingering: [[1], [1, 2], [], [2]], press,
      }),
      promises: [
        actingOrder("beat.1", "beat.4.3", "beat.5", "beat.8"),
        { type: "meet", a: siteAt("horn", mouthpiece), b: region("mouth"), during: actingDuring("beat.1", end) },
      ],
    })),
    workCase({
      name: "ensemble-cello",
      props: [
        CHAIR,
        socialActCase.fixture(
          "cello",
          AutoMovieArchetypeCello.create({
            location: LOCATION, id: "cello", kind: "cello", ...AutoMovieArchetypeCello.REFERENCE.cello,
          }),
          socialActCase.at(0.02, 0.05, 0.5, -20, { x: 1, y: 0, z: 0 }),
        ),
        socialActCase.inHand("bow", AutoMovieArchetypeCello.create({
          location: LOCATION, id: "bow", kind: "bow", ...AutoMovieArchetypeCello.REFERENCE.bow,
        }), "right", "grip"),
      ],
      before: [seated("chair")],
      play: Music.playCello({
        ...MUSIC, cello: "cello", bow: "bow", bpm: 60, rock: 4,
        bowing: { tilt: 0, sounding: -0.3, travel: [0.15, 0.85], clearance: 0.02 },
        phrases: [
          { string: 4, direction: "down", position: "first", beats: 2 },
          { string: 2, direction: "up", position: "first", finger: "ringTip", vibrato: 5, beats: 2 },
          { string: 1, direction: "down", position: "thumb", finger: "indexTip", vibrato: 5, beats: 2 },
        ],
      }),
      promises: [
        actingOrder("beat.1", "beat.3", "beat.5"),
        gripsOn("right", "bow", "grip", "beat.1", end),
        { type: "travel", point: siteAt("bow", "grip"), from: actingAt("beat.1").instants[0]!, to: actingAt("beat.2.3").instants[0]!, minimum: 0.2 },
      ],
    }),
    workCase({
      name: "ensemble-sing-handheld",
      props: [socialActCase.inHand(
        "mic",
        AutoMovieArchetypeMicrophone.create({
          location: LOCATION, id: "mic", kind: "handheld", ...AutoMovieArchetypeMicrophone.REFERENCE.handheld,
        }, 1),
        "right", "grip",
      )],
      play: Music.singWithMicrophone({
        microphone: "mic", mode: "handheld", style: "pop", change: 0.6, release: 1,
        passages: [{ seconds: 2.5 }, { seconds: 2.5, belt: true }],
      }),
      promises: [
        actingOrder("phrase.1", "phrase.2"),
        // It is some centimetres from the lips, and farther at full voice.
        { type: "apart", a: siteAt("mic", "head"), b: region("mouth"), during: actingAt("phrase.1"), minimum: 0.03, maximum: 0.05 },
        { type: "apart", a: siteAt("mic", "head"), b: region("mouth"), during: actingAt("phrase.2"), minimum: 0.09, maximum: 0.11 },
      ],
    }),
    workCase({
      name: "ensemble-dj-mix",
      props: [{
        ...socialActCase.fixture(
          "deck",
          AutoMovieArchetypeDjDeck.create({ location: LOCATION, id: "deck", ...AutoMovieArchetypeDjDeck.REFERENCE }),
          // The operator is on the deck's +Z side.
          socialActCase.at(0, 0.95, 0.5, 180),
        ),
        // The mix pushes both faders from here.
        travels: { crossfader: -0.025, channelFaderRight: -0.02 },
      }],
      play: Music.djTurntableMix({
        ...MUSIC, deck: "deck", bpm: 124, stages: ["cue", "scratch", "eqBuild", "dropHype"], barsPerStage: 1,
      }),
      promises: [
        actingOrder("beat.1", "beat.5", "beat.9", "beat.13"),
        gripsOn("right", "deck", "rightPlatter", "beat.2", "beat.4"),
        gripsOn("left", "deck", "crossfader", "beat.6", "beat.8"),
        { type: "past", point: region("palmRight"), of: region("shoulderRight"), along: { x: 0, y: 1, z: 0 }, during: actingAt("beat.14"), minimum: 0.2 },
      ],
    }),
  ];
}
