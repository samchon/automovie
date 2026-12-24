import { AutoMovieArchetypeHarp, AutoMovieArchetypeHolster, AutoMovieArchetypeSeat, AutoMovieArchetypeUprightPiano } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance, IAutoMoviePhysicalShape } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { armed } from "../internal/armed";
import { rigidCaptureProp } from "../internal/rigidCaptureProp";
import { socialActCase } from "../internal/socialActCase";
import { toolCaseContact } from "../internal/toolCaseContact";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import { guitarSupportFeatures } from "./guitarSupportFeatures";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { region, siteAt, UP, workCase, X } from "./workCase";

const LOCATION = here();

const { FILM_RIGID: RIGID, FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/**
 * A knife leaves its sheath along the opening and goes back into it, a rod goes
 * down a tube, and a passage sounds on the keys of a piano and on the strings of a harp and
 * of a guitar, each note under the finger that plays it.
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
    ...takenShort(), threaded(),
    {
      ...workCase({
        name: "handling-play-piano",
        play: AutoMovieMotionHumanHandling.play({
          instrument: { type: "keys", prefix: "key", prop: "piano", zero: KEY_ZERO, travel: PIANO.dip },
          sides: ["right"], duration: 2.6,
          notes: NOTES.map(({ pitch, digit }, i) => ({ pitch, digit, side: "right", time: BEAT * i, duration: 0.4 })),
        }),
        promises: [...paced(), ...keyed()],
      }),
      placement: {
        model: piano(),
        site: `key${NOTES[0].pitch - KEY_ZERO}`,
        place: (key) => ({
          props: [socialActCase.fixture("piano", piano(), socialActCase.at(-0.15 + key.x, 0.95 - key.y, 0.35 + key.z, 180))],
        }),
      },
    },
    pedalled(),
    ...guitarSupportFeatures(),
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
        notes: NOTES.map(({ pitch, digit }, i) => ({ pitch, digit, side: "right", time: BEAT * i, duration: NOTE })),
      }),
      promises: [
        ...paced(),
        // A string stands upright, so a finger on it is over its foot wherever it plucks.
        ...NOTES.flatMap(({ pitch, tip }, i): readonly IMotionFeaturePromise[] => {
          const pair = { a: region(tip), b: siteAt("harp", `string${pitch}`) };
          return [
            { type: "meet", on: "floor", ...pair, during: actingAt(`press${i + 1}`) },
            // A string sounds once the finger has left it, and it goes on sounding while the note lasts.
            {
              type: "apart", on: "floor", ...pair, minimum: 2 * SITE,
              during: {
                type: "between", from: { type: "after", of: actingEvent(`press${i + 1}`), seconds: LET_GO },
                to: { type: "after", of: actingEvent(`press${i + 1}`), seconds: NOTE },
              },
            },
          ];
        }),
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

/** Each fingertip is on its key, which it has pressed down. */
function keyed(): readonly IMotionFeaturePromise[] {
  return NOTES.flatMap(({ pitch, tip }, i): readonly IMotionFeaturePromise[] => [
    {
      type: "meet", on: "surface", a: region(tip), b: siteAt("piano", `key${pitch - KEY_ZERO}`),
      during: actingAt(`press${i + 1}`),
    },
    {
      type: "travel", point: siteAt("piano", `key${pitch - KEY_ZERO}`), from: actingEvent("start"),
      to: actingEvent(`press${i + 1}`), measure: "height", minimum: -PIANO.dip - 0.001, maximum: -PIANO.dip + 0.001,
    },
  ]);
}

/** The passage on the piano by a seated player whose right foot keeps the damper pedal down under all three notes. */
function pedalled(): IMotionFeatureCase {
  const { attack, start, end, released } = PRESS;
  const second = (seconds: number): IMotionFeatureCase.Instant => ({ type: "after", of: actingEvent("start"), seconds });
  const pedal = siteAt("piano", "damperPedal");
  // The middle of the plate goes down by the turn of the lever it stands on.
  const depth: number = PIANO.pedal.projection * Math.sin(PIANO.pedal.travel * Math.PI / 180);
  return {
    ...workCase({
      name: "handling-play-piano-pedal",
      before: [AutoMovieMotionHumanEveryday.sit({
        descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier: "chair", point: "seat" },
      })],
      play: AutoMovieMotionHumanHandling.play({
        instrument: { type: "keys", prefix: "key", prop: "piano", zero: KEY_ZERO, travel: PIANO.dip },
        sides: ["right"], duration: 3.2,
        notes: NOTES.map(({ pitch, digit }, i) => ({ pitch, digit, side: "right", time: BEAT * i, duration: 0.4 })),
        pedal: {
          side: "right", target: socialActCase.siteOf("piano", "damperPedal"), articulation: "damperPedalHinge",
          presses: [{ attack, start, end, released }], staging: { start: 0.1, end: 3, clearance: 0.05 },
        },
      }),
      promises: [
        ...paced(), ...keyed(),
        ...[start, end].map((at): IMotionFeaturePromise => ({
          type: "travel", point: pedal, from: actingEvent("start"), to: second(at), measure: "height",
          minimum: -depth - RIGID, maximum: -depth + RIGID,
        })),
        {
          type: "meet", a: { type: "socket", socket: "ballRight" }, b: pedal,
          during: { type: "between", from: second(attack), to: second(released) },
        },
        // The pedal is up again and the foot back on the floor.
        { type: "travel", point: pedal, from: actingEvent("start"), to: actingEvent("end"), maximum: SITE },
        { type: "travel", point: region("soleRight"), from: actingEvent("start"), to: actingEvent("end"), maximum: SITE },
      ],
    }),
    placement: {
      model: piano(),
      site: "keybed",
      place: (keybed) => ({
        props: [
          socialActCase.fixture(
            "chair", AutoMovieArchetypeSeat.create({ location: LOCATION, kind: "dining", mass: 5 }, 1), socialActCase.at(0, 0, 0),
          ),
          // It stands on the floor, its keys over the knees.
          socialActCase.fixture("piano", piano(), socialActCase.at(0, 0, 0.42 + keybed.z, 180)),
        ],
      }),
    },
  };
}

/** Seconds of the pedal since the passage starts: on its way down, down, on its way up and up. */
const PRESS = { attack: 0.5, start: 0.7, end: 2.4, released: 2.6 } as const;

/**
 * A take from the sheath cut on either side of the closed grip. Before it the knife stays and
 * the hand is empty. After it the next act draws the knife, though it never left its sheath.
 */
function takenShort(): readonly IMotionFeatureCase[] {
  return ([
    ["before-grip", 0.2, AutoMovieMotionHumanEveryday.stand({ hold: 0.6 })], ["gripped", 0.75, drawn()],
  ] as const).map(([name, ratio, next]): IMotionFeatureCase => ({
    name: `handling-take-from-carrier-cut-${name}`, location: LOCATION, performers: socialActCase.ONE, props: sheathed(),
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ id: "stand", location: LOCATION, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }) })
      .play({
        id: "take", location: LOCATION, interruptedBy: { performer: "a", action: "act" },
        ...AutoMovieMotionHumanHandling.takeFromCarrier({ prop: "knife", handle: "grip", hand: "right", lift: 0, reach: 0.4, gripClosed: 0.4 }),
      })
      .until({ type: "share", ratio })
      .play({ id: "act", location: LOCATION, ...next }),
    promises: name === "gripped" ? [
      {
        type: "contact", part: "rightHand", kind: "grip", with: "knife", open: true, during: actingDuring("start", "drawn"),
      },
      {
        type: "travel", point: siteAt("knife", "point"), from: { type: "film", bound: "start" }, to: actingEvent("drawn"),
        along: UP, minimum: BLADE + CLEAR - SITE, maximum: BLADE + CLEAR + SITE,
      },
    ] : [
      {
        type: "travel", point: siteAt("knife", "point"),
        from: { type: "film", bound: "start" }, to: { type: "film", bound: "end" }, maximum: SITE,
      },
      { type: "contact", part: "rightHand", kind: "grip", with: "knife", open: false, during: actingAt("end") },
    ],
  }));
}

/** A rod put down a square tube by way of a place beside it, its mouth and a place halfway down. */
function threaded(): IMotionFeatureCase {
  const { mouth, halfway, seat, beside } = TUBE;
  const tip = siteAt("rod", "tip");
  const at = (site: string, during: IMotionFeatureCase.Span): IMotionFeaturePromise => ({
    type: "meet", a: tip, b: siteAt("tube", site), during,
  });
  return workCase({
    name: "handling-put-down-aperture-by-way",
    props: [tube(), rod()],
    play: AutoMovieMotionHumanHandling.putDownAperture({
      prop: "rod", hand: "right",
      onto: { prop: "tube", via: "tip", approach: ["beside"], aperture: "mouth", insertion: ["halfway"], point: "seat" },
      carry: 0.6, stops: [0.3, 0.2, 0.2], releaseSeconds: 0.2, release: 0.4, retreat: 0.06,
    }),
    promises: [
      actingOrder("aperture", "placed", "release"),
      at("beside", { type: "at", instants: [{ type: "after", of: actingEvent("start"), seconds: 0.6 }] }),
      at("mouth", actingAt("aperture")),
      at("halfway", { type: "at", instants: [{ type: "after", of: actingEvent("aperture"), seconds: 0.2 }] }),
      at("seat", actingDuring("placed", "end")),
      { type: "apart", on: "floor", a: tip, b: siteAt("tube", "seat"), maximum: SITE, during: actingDuring("aperture", "end") },
      { type: "travel", point: tip, from: actingEvent("aperture"), to: actingEvent("placed"), along: UP, maximum: seat - mouth + SITE },
      { type: "contact", part: "rightHand", kind: "grip", with: "rod", open: false, during: actingAt("end") },
    ],
  });

  /** A tube with an open top on a stand at the right hand. */
  function tube(): IAutoMovieMotionPerformance.IProp {
    const { inner, wall } = TUBE;
    const face = (id: string, x: number, z: number): IAutoMoviePhysicalShape => ({
      id, material: "wood", kind: "box", transform: socialActCase.at(x, mouth / 2, z),
      halfExtents: { x: x === 0 ? inner + wall : wall / 2, y: mouth / 2, z: x === 0 ? wall / 2 : inner },
    });
    const off: number = inner + wall / 2;
    const place = (id: string, x: number, y: number) => toolCaseContact(id, "surface", { x, y, z: 0 }, UP, X);
    return {
      ...rigidCaptureProp(
        { id: "tube", location: LOCATION, frame: socialActCase.at(-0.2, 0.75, 0.35), points: {} }, "tube",
        { mass: 0.4, centerOfMass: { x: 0, y: mouth / 2, z: 0 } },
        [face("left", off, 0), face("right", -off, 0), face("front", 0, off), face("back", 0, -off)],
        [
          toolCaseContact("mouth", "aperture", { x: 0, y: mouth, z: 0 }, UP, X, { width: 2 * inner, depth: 2 * inner }),
          place("beside", beside.x, beside.y), place("halfway", 0, halfway),
          toolCaseContact("seat", "socket", { x: 0, y: seat, z: 0 }, UP, X),
        ],
      ),
      fixed: true,
    };
  }

  /** A round rod held near its upper end, its tip down. */
  function rod(): IAutoMovieMotionPerformance.IProp {
    const [radius, half] = [0.01, 0.15] as const;
    return {
      ...rigidCaptureProp(
        { id: "rod", location: LOCATION, frame: socialActCase.at(0, 0, 0), points: {} }, "rod",
        { mass: 0.06, centerOfMass: { x: 0, y: half, z: 0 } },
        [{ id: "stick", material: "wood", kind: "capsule", radius, halfLength: half - radius, transform: socialActCase.at(0, half, 0) }],
        [
          // The place at the tip looks up like the places of the tube, so the rod stands upright on each of them.
          toolCaseContact("tip", "surface", { x: 0, y: 0, z: 0 }, UP, X),
          toolCaseContact("grip", "handle", { x: 0, y: 0.24, z: 0 }, { x: 0, y: 0, z: -1 }, UP, {
            grip: "precision", symmetry: "round", aperture: 2 * radius, length: 0.06,
          }),
        ],
      ),
      held: { subject: "a", side: "right", site: "grip" },
    };
  }
}

/** The tube: half its opening and its wall, and the heights of its places, metres. */
const TUBE = { inner: 0.018, wall: 0.006, mouth: 0.12, halfway: 0.06, seat: 0.005, beside: { x: 0.1, y: 0.2 } } as const;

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

/** Seconds a note lasts. */
const NOTE = 0.4;

/** Seconds after its onset by which a plucking finger is off the string. */
const LET_GO = 0.15;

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
