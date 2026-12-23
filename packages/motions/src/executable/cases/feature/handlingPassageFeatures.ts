import { AutoMovieArchetypeHarp, AutoMovieArchetypeHolster, AutoMovieArchetypeSeat, AutoMovieArchetypeUprightPiano } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { armed } from "../internal/armed";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { region, siteAt, UP, workCase } from "./workCase";

const LOCATION = here();

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/**
 * A knife leaves its sheath along the opening and goes back into it, and a
 * passage sounds on the keys of a piano and on the strings of a harp, each note
 * under the finger that plays it.
 */
export function handlingPassageFeatures(): readonly IMotionFeatureCase[] {
  return [
    workCase({
      name: "handling-draw-from-carrier",
      props: sheathed(),
      before: [taken()],
      play: drawn(),
      promises: [
        // The point comes out over the mouth and the blade keeps to the line of the opening.
        {
          type: "travel", point: siteAt("knife", "point"), from: actingEvent("start"), to: actingEvent("drawn"),
          along: UP, minimum: BLADE + CLEAR - SITE, maximum: BLADE + CLEAR + SITE,
        },
        {
          type: "apart", on: "floor", a: siteAt("knife", "point"), b: siteAt("sheath", "mouth"), maximum: SITE,
          during: actingDuring("start", "drawn"),
        },
        {
          type: "contact", part: "rightHand", kind: "grip", with: "knife", open: true,
          during: actingDuring("start", "drawn"),
        },
      ],
    }),
    workCase({
      name: "handling-put-down-aperture",
      props: sheathed(),
      before: [taken(), drawn()],
      play: AutoMovieMotionHumanHandling.putDownAperture({
        prop: "knife", hand: "right", onto: { prop: "sheath", aperture: "sheathEntry", point: "sheathSeat" },
        carry: 0.4, stops: [0.45], releaseSeconds: 0.2, release: 0.35, retreat: 0.08,
      }),
      promises: [
        actingOrder("aperture", "placed", "release"),
        // The point stands over the mouth, goes straight in and stays the length of the blade below it.
        {
          type: "past", point: siteAt("knife", "point"), of: siteAt("sheath", "mouth"), along: UP,
          minimum: CLEAR - SITE, during: actingAt("aperture"),
        },
        {
          type: "apart", on: "floor", a: siteAt("knife", "point"), b: siteAt("sheath", "mouth"), maximum: SITE,
          during: actingDuring("aperture", "end"),
        },
        {
          type: "past", point: siteAt("knife", "point"), of: siteAt("sheath", "mouth"), along: UP,
          minimum: -BLADE - SITE, maximum: -BLADE + SITE, during: actingDuring("placed", "end"),
        },
        {
          type: "contact", part: "rightHand", kind: "grip", with: "knife", open: false, during: actingAt("end"),
        },
      ],
    }),
    {
      ...workCase({
        name: "handling-play-piano",
        play: AutoMovieMotionHumanHandling.play({
          instrument: { type: "keys", prefix: "key", prop: "piano", zero: KEY_ZERO, travel: PIANO.dip },
          sides: ["right"], duration: 2.6,
          notes: NOTES.map(({ pitch, digit }, i) => ({ pitch, digit, side: "right", time: BEAT * i, duration: 0.4 })),
        }),
        promises: [
          ...paced(),
          // Each fingertip is on its key, which it has pressed down.
          ...NOTES.flatMap(({ pitch, tip }, i): IMotionFeaturePromise[] => [
            {
              type: "meet", on: "surface", a: region(tip), b: siteAt("piano", `key${pitch - KEY_ZERO}`),
              during: actingAt(`press${i + 1}`),
            },
            {
              type: "travel", point: siteAt("piano", `key${pitch - KEY_ZERO}`), from: actingEvent("start"),
              to: actingEvent(`press${i + 1}`), measure: "height", minimum: -PIANO.dip - 0.001, maximum: -PIANO.dip + 0.001,
            },
          ]),
        ],
      }),
      placement: {
        model: piano(),
        site: `key${NOTES[0].pitch - KEY_ZERO}`,
        place: (key) => ({
          props: [socialActCase.fixture("piano", piano(), socialActCase.at(-0.15 + key.x, 0.95 - key.y, 0.35 + key.z, 180))],
        }),
      },
    },
    workCase({
      name: "handling-play-harp",
      props: [
        socialActCase.fixture(
          "chair", AutoMovieArchetypeSeat.create({ location: LOCATION, kind: "dining", mass: 5 }, 1), socialActCase.at(0, 0, 0),
        ),
        socialActCase.fixture(
          "harp", AutoMovieArchetypeHarp.create({ location: LOCATION, id: "harp", ...AutoMovieArchetypeHarp.REFERENCE }),
          socialActCase.at(-0.12, 0, 0.2),
        ),
      ],
      before: [AutoMovieMotionHumanEveryday.sit({
        descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier: "chair", point: "seat" },
      })],
      play: AutoMovieMotionHumanHandling.harp({
        prop: "harp", sides: ["right"], duration: 2.6,
        notes: NOTES.map(({ pitch, digit }, i) => ({ pitch, digit, side: "right", time: BEAT * i, duration: 0.4 })),
      }),
      promises: [
        ...paced(),
        // A string stands upright, so a finger on it is over its foot wherever it plucks.
        ...NOTES.map(({ pitch, tip }, i): IMotionFeaturePromise => ({
          type: "meet", on: "floor", a: region(tip), b: siteAt("harp", `string${pitch}`), during: actingAt(`press${i + 1}`),
        })),
      ],
    }),
  ];
}

/** The notes sound in their order, a beat apart, and the passage starts with the first. */
function paced(): readonly IMotionFeaturePromise[] {
  return [
    actingOrder("play", "press2", "press3"),
    ...([1, 2] as const).map((i): IMotionFeaturePromise => ({
      type: "last", from: actingEvent(`press${i}`), to: actingEvent(`press${i + 1}`), minimum: BEAT - 0.001, maximum: BEAT + 0.001,
    })),
  ];
}

/** Metres from the shoulder of the knife to its point. */
const BLADE = 0.178;

/** Metres of the point over the mouth when the knife is drawn. */
const CLEAR = 0.03;

/** The knife in a sheath that stands at the right hand, its mouth up. */
function sheathed(): IAutoMovieMotionPerformance.IProp[] {
  return [
    socialActCase.fixture("sheath", AutoMovieArchetypeHolster.create({
      location: LOCATION, id: "sheath", kind: "sheath", blade: "knife",
      length: 0.34, width: 0.045, thickness: 0.016, wall: 0.004, throat: 0.04, throatLip: 0.006, mass: 0.1,
    }, 1), socialActCase.at(-0.25, 0.6, 0.25)),
    {
      ...socialActCase.loose("knife", armed.knife("knife"), socialActCase.at(0, 0, 0)),
      mate: AutoMovieMotionProp.sheathe("sheath", "knife", {
        mouth: "mouth", tip: "point", handle: "grip", clearance: CLEAR,
      }).seat,
    },
  ];
}

/** Close the right hand on the sheathed knife. */
const taken = () => AutoMovieMotionHumanHandling.takeFromCarrier({
  prop: "knife", handle: "grip", hand: "right", lift: 0, reach: 0.4,
});

const drawn = () => AutoMovieMotionHumanHandling.drawFromCarrier({
  prop: "knife", duration: 0.45, from: {
    prop: "sheath", aperture: "sheathEntry", point: "sheathSeat", slider: "sheathSlider", slide: "sheathSlide",
  },
});

/** Three white notes of the right hand and the fingers that play them. */
const NOTES = [
  { pitch: 60, digit: "indexTip", tip: "indexTipRight" },
  { pitch: 62, digit: "middleTip", tip: "middleTipRight" },
  { pitch: 64, digit: "ringTip", tip: "ringTipRight" },
] as const;

/** Seconds between two notes. */
const BEAT = 0.5;

/** The pitch below that of the piano's first key. */
const KEY_ZERO = 20;

/** An authored upright piano. */
const PIANO = {
  width: 1.53, height: 1.21, depth: 0.61, mass: 228, keyHeight: 0.711, octave: 0.165, keyLength: 0.15,
  blackLength: 0.095, dip: 0.01, blackRise: 0.0127, white: 0.02, blackWidth: 0.0137, gap: 0.001, cheek: 0.06,
  fallboard: 0.015, bedThickness: 0.04,
  pedal: { right: 0.09, restHeight: 0.067, projection: 0.095, width: 0.047, depth: 0.115, thickness: 0.012, travel: 7.256747307537 },
} as const;

const piano = () => AutoMovieArchetypeUprightPiano.create({ location: LOCATION, id: "piano", ...PIANO }, 1);
