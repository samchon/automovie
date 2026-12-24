import {
  AutoMovieArchetypeCello,
  AutoMovieArchetypeDjDeck,
  AutoMovieArchetypeDrumKit,
  AutoMovieArchetypeGuitar,
  AutoMovieArchetypeHeadphones,
  AutoMovieArchetypeInstrument,
  AutoMovieArchetypeMicrophone,
  AutoMovieArchetypeSeat,
  AutoMovieArchetypeWindInstrument,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanMusic as Music } from "../../../templates/performance/music/AutoMovieMotionHumanMusic";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import { ACTING_LINE, actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { gripsOn, region, siteAt, still, UP, workCase, X } from "./workCase";

const LOCATION = here();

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

/** A site of each wind instrument away from the lips. */
const HANDS = { flute: "rightKeyRow", saxophone: "rightKeys", trumpet: "valve3" } as const;

const MUSIC = { opening: 1.2, release: 1 } as const;

const guitar = (handed: "right" | "left" = "right") => AutoMovieArchetypeGuitar.create({
  handed, location: LOCATION, id: "guitar", bodyLength: 0.508, bodyWidth: 0.397, bodyDepth: 0.124, mass: 1.93,
  neckThickness: 0.022, head: 0.19, headWidthRatio: 1.6,
}, 1);

/** A straight microphone stand, 1.45 m to its head, whose front looks back at the singer. */
const stand = () => rigidCaptureProp(
  { id: "stand", location: LOCATION, frame: socialActCase.at(0, 0, 0.45, 180), points: {} },
  "microphone-stand",
  { mass: 5, centerOfMass: { x: 0, y: 0.2, z: 0 } },
  [
    {
      id: "foot", material: "steel", kind: "box", halfExtents: { x: 0.14, y: 0.01, z: 0.14 },
      transform: { position: { x: 0, y: 0.01, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    {
      id: "shaft", material: "steel", kind: "capsule", radius: 0.012, halfLength: 0.7,
      transform: { position: { x: 0, y: 0.73, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
  ],
  [
    ...([["clip", 1.32], ["shaftGrip", 1.1]] as const).map(([id, y]) => toolCaseContact(
      id, "handle", { x: 0, y, z: 0 }, { x: 0, y: 0, z: 1 }, UP, { grip: "power", aperture: 0.024, length: 0.12 },
    )),
    toolCaseContact("head", "surface", { x: 0, y: 1.45, z: 0 }, UP, X),
    toolCaseContact("base", "surface", { x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }, X),
  ],
);

/** The two passages of a song on a stand that tips toward the singer at full voice. */
const onStand = (name: string, belted: 0 | 1, speech?: true): IMotionFeatureCase => {
  const loud = `phrase.${belted + 1}`;
  const quiet = `phrase.${2 - belted}`;
  return workCase({
    name: `ensemble-sing-stand-${name}`,
    props: [stand()],
    play: Music.singWithMicrophone({
      microphone: "stand", mode: "stand", style: "rock", change: 0.8, release: 1.2, tilt: 6,
      passages: [
        { seconds: 2.5, belt: belted === 0, ...(speech === undefined ? {} : { speech: ACTING_LINE }) },
        { seconds: 2.5, belt: belted === 1 },
      ],
    }),
    promises: [
      actingOrder("phrase.1", "phrase.2"),
      gripsOn("right", "stand", "clip", "phrase.1", "release"),
      gripsOn("left", "stand", "shaftGrip", "phrase.1", "release"),
      // A stand of 1.45 m that tips 6 degrees brings its head 0.15 m nearer, and its foot stays.
      {
        type: "travel", point: siteAt("stand", "head"), from: actingEvent(quiet), to: actingEvent(loud),
        along: { x: 0, y: 0, z: -1 }, minimum: 0.13, maximum: 0.17,
      },
      still("stand", "base", "phrase.1", "end"),
      still("stand", "head", quiet, "end"),
      // The brows of the style are up either way. Its mouth is wide open only where no words move it.
      { type: "show", channel: "browInnerUpLeft", during: actingAt(loud), minimum: 0.5 },
      speech === undefined
        ? { type: "show", channel: "jawOpen", during: actingAt(loud), minimum: 0.6 }
        : { type: "show", channel: "mouthStretchLeft", during: actingAt(loud), maximum: 0.05, untouched: true },
    ],
  });
};

/** Passages for guitar, drums, winds, cello, voice and turntables. None has been played yet. */
export function ensembleFeatures(): readonly IMotionFeatureCase[] {
  const end = "release";
  return [
    ...(["strum", "fingerpick"] as const).map((style) => workCase({
      name: `ensemble-guitar-${style}`,
      props: [CHAIR, socialActCase.loose(
        "guitar",
        guitar(),
        socialActCase.at(-0.1, 0.72, 0.22, 90, X),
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
        style === "fingerpick"
          // The second eighth is the index finger's, down in the plane of the strings.
          ? { type: "meet", a: region("indexTipRight"), b: siteAt("guitar", "string3"), during: actingAt("beat.1.3"), on: "surface" }
          // A stroke on the beat goes down: over the low strings first, which are the upper ones.
          : {
            type: "travel", point: region("indexTipRight"), from: actingEvent("beat.1.4"), to: actingEvent("beat.2.2"),
            measure: "height", maximum: -0.06,
          },
      ],
    })),
    // The mirror image: the neck to the player's right, the left hand over the strings.
    workCase({
      name: "ensemble-guitar-left",
      props: [CHAIR, socialActCase.loose(
        "guitar", guitar("left"), socialActCase.at(0.1, 0.72, 0.22, 180, { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 }),
      )],
      before: [seated("chair")],
      play: Music.playGuitar({
        ...MUSIC, guitar: "guitar", stance: "seated", style: "strum", dominantHand: "left", bpm: 90, bars: 2, neckDepth: 0.03,
        chordChanges: [{ beat: 1, fret: 0, shape: "open" }, { beat: 5, fret: 5, shape: "barre" }],
      }),
      promises: [
        actingOrder("beat.1", "beat.5", "beat.8"),
        {
          type: "meet", a: region("indexTipRight"), b: siteAt("guitar", "fret5"), during: actingAt("beat.5"), within: 0.05,
        },
        {
          type: "travel", point: region("indexTipLeft"), from: actingEvent("beat.1.4"), to: actingEvent("beat.2.2"),
          measure: "height", maximum: -0.06,
        },
        // The highest string is the lowest one in the air, and the hand comes to it last.
        { type: "past", point: siteAt("guitar", "string6"), of: siteAt("guitar", "string1"), along: UP, during: actingAt("beat.1"), minimum: 0 },
      ],
    }),
    // The guitar hangs before the hips, and the player stands.
    workCase({
      name: "ensemble-guitar-strap",
      props: [{
        ...socialActCase.loose("guitar", guitar(), socialActCase.at(0, 0, 0)),
        worn: { subject: "a", bone: "hips", offset: socialActCase.at(-0.08, 0.14, 0.2, 90, X) },
      }],
      play: Music.playGuitar({
        ...MUSIC, guitar: "guitar", stance: "standingStrap", style: "strum", bpm: 90, bars: 2, neckDepth: 0.03,
        chordChanges: [{ beat: 1, fret: 0, shape: "open" }, { beat: 5, fret: 5, shape: "barre" }],
      }),
      promises: [
        actingOrder("beat.1", "beat.5", "beat.8"),
        {
          type: "meet", a: region("indexTipLeft"), b: siteAt("guitar", "fret5"), during: actingAt("beat.5"), within: 0.05,
        },
        // The hand crosses the strings from one beat to the offbeat after it.
        {
          type: "swings", point: region("indexTipRight"), along: { x: 0, y: -1, z: 0 }, count: 4, least: 0.04,
          during: actingDuring("beat.1", "beat.5"),
        },
        { type: "end", base: "standing" },
      ],
    }),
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
        crashOnBeatOne: true, raise: { left: 0.12, right: 0.2 }, pedals: { kick: 10, hiHat: 12 },
      }),
      promises: [
        actingOrder("beat.1", "beat.2", "beat.8"),
        { type: "meet", a: siteAt("right", "face"), b: siteAt("kit", "crashCymbal"), during: actingAt("beat.1") },
        { type: "meet", a: siteAt("right", "face"), b: siteAt("kit", "hiHat"), during: actingAt("beat.2", "beat.3") },
        { type: "meet", a: siteAt("left", "face"), b: siteAt("kit", "snare"), during: actingAt("beat.2", "beat.4") },
        // The last stroke falls on the seam to the next passage.
        { type: "meet", a: siteAt("right", "face"), b: siteAt("kit", "hiHat"), during: actingAt("release") },
        // The foot shuts the hi-hat over its gap of 50 mm, holds it shut and lets it open.
        {
          type: "travel", point: siteAt("kit", "hiHat"), from: actingEvent("start"), to: actingEvent("beat.1"),
          measure: "height", minimum: -0.055, maximum: -0.045,
        },
        still("kit", "hiHat", "beat.1", "release"),
        still("kit", "hiHat", "start", "end"),
        // The right forearm crosses over the left one, and neither goes into the kit.
        {
          type: "clears", bones: ["leftLowerArm", "rightLowerArm", "leftHand", "rightHand"], prop: "kit",
          during: actingDuring("beat.1", "release"),
        },
      ],
    }),
    ...([
      ["flute", "embouchure", 0.0016, "rightKey"], ["saxophone", "mouthpiece", 0.0038, "rightKey"], ["trumpet", "mouthpiece", 0.014, "valve"],
    ] as const).map(([kind, mouthpiece, press, key]) => workCase({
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
        // The mouthpiece keeps one slant to the face, so the whole instrument goes with the head.
        { type: "stays", point: siteAt("horn", HANDS[kind]), on: { type: "joint", bone: "head" }, during: actingDuring("beat.1", end), within: AutoMovieGeometryFilmToleranceOperations.FILM_SITE },
        // Each finger is on its own key when the key is down.
        { type: "meet", a: region("indexTipRight"), b: siteAt("horn", `${key}1`), during: actingAt("beat.1", "beat.2", "beat.5") },
        { type: "meet", a: region("middleTipRight"), b: siteAt("horn", `${key}2`), during: actingAt("beat.2", "beat.4", "beat.6") },
        // The trunk bends back on the first beat of a bar and takes the front of the instrument up.
        ...(kind === "flute" ? [] : [{
          type: "travel" as const, point: siteAt("horn", kind === "trumpet" ? "valve3" : "bell"),
          from: actingEvent("beat.4"), to: actingEvent("beat.5"), measure: "height" as const, minimum: 0.02,
        }]),
      ],
    })),
    // The second player starts at the very frog over the middle of the string.
    ...([["", -0.3, [0.15, 0.85]], ["-frog", 0, [0, 0.8]]] as const).map(([name, sounding, travel]) => workCase({
      name: `ensemble-cello${name}`,
      props: [
        CHAIR,
        socialActCase.fixture(
          "cello",
          AutoMovieArchetypeCello.create({
            location: LOCATION, id: "cello", kind: "cello", ...AutoMovieArchetypeCello.REFERENCE.cello,
          }),
          socialActCase.at(0.02, 0.05, 0.5, -20, X),
        ),
        socialActCase.inHand("bow", AutoMovieArchetypeCello.create({
          location: LOCATION, id: "bow", kind: "bow", ...AutoMovieArchetypeCello.REFERENCE.bow,
        }), "right", "grip"),
      ],
      before: [seated("chair")],
      play: Music.playCello({
        ...MUSIC, cello: "cello", bow: "bow", bpm: 60, rock: 4,
        bowing: { tilt: 0, sounding, travel, clearance: 0.02 },
        phrases: [
          { string: 4, direction: "down", position: "first", beats: 2 },
          { string: 2, direction: "up", position: "first", finger: "ringTip", vibrato: 5, beats: 2 },
          { string: 1, direction: "down", position: "thumb", finger: "indexTip", vibrato: 5, beats: 2 },
        ],
      }),
      promises: [
        actingOrder("beat.1", "beat.3", "beat.5"),
        gripsOn("right", "bow", "grip", "beat.1", end),
        { type: "travel", point: siteAt("bow", "grip"), from: actingEvent("beat.1"), to: actingEvent("beat.2.3"), minimum: 0.35 },
        // The end of the hair lies on the string as a down-bow starts and as an up-bow ends.
        ...(sounding === 0
          ? ([["string4", "beat.1"], ["string2", "beat.4.3"], ["string1", "beat.5"]] as const).map(([string, event]) => ({
            type: "meet" as const, a: siteAt("bow", "hairFrog"), b: siteAt("cello", string), during: actingAt(event),
          }))
          : []),
      ],
    })),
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
    onStand("quiet-first", 1), onStand("belt-first", 0), onStand("words", 0, true),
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
        // In the build the right hand takes the channel fader up, and it is back on the drop.
        gripsOn("right", "deck", "channelFaderRight", "beat.10", "beat.12"),
        {
          type: "travel", point: siteAt("deck", "channelFaderRight"), from: actingEvent("beat.10"), to: actingEvent("beat.11.4"),
          minimum: 0.035,
        },
        still("deck", "channelFaderRight", "beat.10", "beat.12"),
        { type: "past", point: region("palmRight"), of: region("shoulderRight"), along: UP, during: actingAt("beat.14"), minimum: 0.2 },
      ],
    }),
    // The cup of the headphones round the neck goes to the ear and back.
    workCase({
      name: "ensemble-dj-headphones",
      props: [
        socialActCase.fixture(
          "deck",
          AutoMovieArchetypeDjDeck.create({ location: LOCATION, id: "deck", ...AutoMovieArchetypeDjDeck.REFERENCE }),
          socialActCase.at(0, 0.95, 0.5, 180),
        ),
        {
          ...socialActCase.loose("headphones", AutoMovieArchetypeHeadphones.create({
            location: LOCATION, id: "headphones", kind: "overEar", ...AutoMovieArchetypeHeadphones.REFERENCE.overEar,
          }), socialActCase.at(0, 0, 0)),
          // The band behind the neck and the cups before it.
          worn: { subject: "a", bone: "neck", offset: socialActCase.at(0, 0.03, 0.13, -90, X) },
        },
      ],
      play: Music.djTurntableMix({ ...MUSIC, deck: "deck", headphones: "headphones", bpm: 100, stages: ["cue"], barsPerStage: 1 }),
      promises: [
        actingOrder("beat.1", "beat.2", "beat.3", "beat.4"),
        gripsOn("left", "headphones", "leftCup", "beat.2", "beat.3.3"),
        { type: "apart", a: siteAt("headphones", "leftEarSeat"), b: region("earLeft"), during: actingAt("start"), minimum: 0.08 },
        { type: "meet", a: siteAt("headphones", "leftEarSeat"), b: region("earLeft"), during: actingDuring("beat.3", "beat.3.3"), within: 0.02 },
        {
          type: "stays", point: siteAt("headphones", "neckWear"), on: { type: "joint", bone: "neck" },
          during: actingDuring("beat.4", "end"), within: 0.01,
        },
        { type: "apart", a: siteAt("headphones", "leftEarSeat"), b: region("earLeft"), during: actingAt("end"), minimum: 0.08 },
      ],
    }),
    // An author's own stage: the left hand turns the middle knob while the right palm is raised.
    workCase({
      name: "ensemble-dj-own-stage",
      props: [socialActCase.fixture(
        "deck",
        AutoMovieArchetypeDjDeck.create({ location: LOCATION, id: "deck", ...AutoMovieArchetypeDjDeck.REFERENCE }),
        socialActCase.at(0, 0.95, 0.5, 180),
      )],
      play: Music.djTurntableMix({
        ...MUSIC, deck: "deck", bpm: 110, barsPerStage: 1,
        stages: [{
          hands: { left: { site: "eqMidRight" }, right: { palms: [[0.4, 1.2, 0.5]] } },
          joints: { eqMidRight: [{ beat: 2, travel: 0 }, { beat: 3, travel: -60, stop: true }, { beat: 4, travel: 0 }] },
        }],
      }),
      promises: [
        actingOrder("beat.1", "beat.3", "beat.4"),
        gripsOn("left", "deck", "eqMidRight", "beat.2", "beat.4"),
        { type: "past", point: region("palmRight"), of: region("shoulderRight"), along: UP, during: actingAt("beat.3"), minimum: 0.2 },
      ],
    }),
  ];
}
