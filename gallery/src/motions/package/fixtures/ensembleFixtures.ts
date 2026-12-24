import {
  AutoMovieArchetypeCello,
  AutoMovieArchetypeDjDeck,
  AutoMovieArchetypeDrumKit,
  AutoMovieArchetypeGuitar,
  AutoMovieArchetypeInstrument,
  AutoMovieArchetypeMicrophone,
  AutoMovieArchetypeWindInstrument,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { at, chair, fixture, inHand, loose, sit, work } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/ensembleFixtures.ts", line: 1, column: 1,
};

const stick = (id: string) => AutoMovieArchetypeInstrument.createDrumstick({
  location: LOCATION, id, bead: 0.009, grip: 0.105, shaftFraction: 0.8, neckRatio: 0.55, mass: 0.05,
});

const MUSIC = { opening: 1.2, release: 1 } as const;

/**
 * Passages for guitar, drums, winds, cello, voice and turntables. Hands, thighs and
 * knees meet each instrument at its own sites.
 *
 * @todo Waits for the engine to lay a prop against a body that has already sat down. Then
 *   the lap of the guitar lies on the thigh and the cello stands between the knees from the
 *   first second, and the places where both wait in the world go.
 */
export function ensembleFixtures(): readonly MotionFixture[] {
  return [
    ...(["strum", "fingerpick"] as const).map((style) => work({
      props: [chair(), loose(
        "guitar",
        AutoMovieArchetypeGuitar.create({
          location: LOCATION, id: "guitar", bodyLength: 0.508, bodyWidth: 0.397, bodyDepth: 0.124, mass: 1.93,
          neckThickness: 0.022, head: 0.19, headWidthRatio: 1.6,
        }, 1),
        at(-0.1, 0.72, 0.22, 90, { x: 1, y: 0, z: 0 }),
      )],
      before: [sit("chair")],
      play: act("playGuitar", {
        ...MUSIC, guitar: "guitar", stance: "seated", style, bpm: 90, bars: 2, neckDepth: 0.03,
        chordChanges: [{ beat: 1, fret: 0, shape: "open" }, { beat: 5, fret: 5, shape: "barre" }],
      }),
    })),
    work({
      props: [
        fixture(
          "kit",
          AutoMovieArchetypeDrumKit.create({ location: LOCATION, id: "kit", ...AutoMovieArchetypeDrumKit.REFERENCE }),
          at(0, 0, 0),
        ),
        inHand("left", stick("left"), "left", "grip"),
        inHand("right", stick("right"), "right", "grip"),
      ],
      before: [sit("kit")],
      play: act("playDrumKit", {
        ...MUSIC, kit: "kit", leftStick: "left", rightStick: "right", groove: "rockBeat", bpm: 100, bars: 2,
        crashOnBeatOne: true, raise: { left: 0.12, right: 0.2 }, pedals: { kick: 10, hiHat: 10 },
      }),
    }),
    ...([
      ["flute", 25], ["saxophone", 25], ["trumpet", 0.014],
    ] as const).map(([kind, press]) => work({
      props: [inHand(
        "horn",
        AutoMovieArchetypeWindInstrument.create({
          location: LOCATION, id: "horn", kind, ...AutoMovieArchetypeWindInstrument.REFERENCE[kind],
        }),
        "left", kind === "trumpet" ? "leftGrip" : kind === "flute" ? "leftKeyRow" : "leftKeys",
      )],
      play: act("playWindInstrument", {
        ...MUSIC, prop: "horn", instrumentKind: kind, bpm: 96, phraseBars: [1, 1], intensity: "expressive",
        fingering: [[1], [1, 2], [], [2]], press,
      }),
    })),
    work({
      props: [
        chair(),
        fixture(
          "cello",
          AutoMovieArchetypeCello.create({
            location: LOCATION, id: "cello", kind: "cello", ...AutoMovieArchetypeCello.REFERENCE.cello,
          }),
          at(0.02, 0.05, 0.5, -20, { x: 1, y: 0, z: 0 }),
        ),
        inHand("bow", AutoMovieArchetypeCello.create({
          location: LOCATION, id: "bow", kind: "bow", ...AutoMovieArchetypeCello.REFERENCE.bow,
        }), "right", "grip"),
      ],
      before: [sit("chair")],
      play: act("playCello", {
        ...MUSIC, cello: "cello", bow: "bow", bpm: 60, rock: 4,
        bowing: { tilt: 0, sounding: -0.3, travel: [0.15, 0.85], clearance: 0.02 },
        phrases: [
          { string: 4, direction: "down", position: "first", beats: 2 },
          { string: 2, direction: "up", position: "first", finger: "ringTip", vibrato: 5, beats: 2 },
          { string: 1, direction: "down", position: "thumb", finger: "indexTip", vibrato: 5, beats: 2 },
        ],
      }),
    }),
    work({
      props: [inHand(
        "mic",
        AutoMovieArchetypeMicrophone.create({
          location: LOCATION, id: "mic", kind: "handheld", ...AutoMovieArchetypeMicrophone.REFERENCE.handheld,
        }, 1),
        "right", "grip",
      )],
      play: act("singWithMicrophone", {
        microphone: "mic", mode: "handheld", style: "pop", change: 0.6, release: 1,
        passages: [{ seconds: 2.5 }, { seconds: 2.5, belt: true }],
      }),
    }),
    work({
      props: [{
        ...fixture(
          "deck",
          AutoMovieArchetypeDjDeck.create({ location: LOCATION, id: "deck", ...AutoMovieArchetypeDjDeck.REFERENCE }),
          // The operator is on the deck's +Z side.
          at(0, 0.95, 0.5, 180),
        ),
        // Both faders stand near the end they are moved from.
        travels: { crossfader: -0.025, channelFaderRight: -0.02 },
      }],
      play: act("djTurntableMix", {
        ...MUSIC, deck: "deck", bpm: 124, stages: ["cue", "scratch", "eqBuild", "dropHype"], barsPerStage: 1,
      }),
    }),
  ];
}
