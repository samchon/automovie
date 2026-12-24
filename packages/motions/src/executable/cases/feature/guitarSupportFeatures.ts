import { AutoMovieArchetypeGuitar, AutoMovieArchetypeInstrumentAccessory, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieMotionHumanInstrumentPassage, IAutoMovieMotionPerformance } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { region, siteAt, UP, workCase, X } from "./workCase";

const LOCATION = here();

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/**
 * Two fretted notes strummed once, on a guitar that lies on the thigh of a seated player and
 * on one that hangs from the shoulder of a standing one.
 */
export function guitarSupportFeatures(): readonly IMotionFeatureCase[] {
  return [
    workCase({
      name: "handling-play-guitar-lap",
      props: [
        socialActCase.fixture(
          "chair", AutoMovieArchetypeSeat.create({ location: LOCATION, kind: "dining", mass: 5 }, 1), socialActCase.at(0, 0, 0),
        ),
        {
          ...guitar(),
          mate: {
            type: "contact", wearer: "a", bone: "leftUpperLeg", region: "thighFrontLeft", site: "lap", offset: socialActCase.at(0, 0, 0),
          },
        },
      ],
      before: [AutoMovieMotionHumanEveryday.sit({
        descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier: "chair", point: "seat" },
      })],
      play: AutoMovieMotionHumanHandling.play({ ...CHORD, support: { type: "lap", side: "left", site: "lap" } }),
      promises: [
        ...strummed(),
        { type: "contact", part: "leftUpperLeg", kind: "bear", with: "guitar", open: true, during: actingDuring("start", "end") },
        { type: "stays", point: siteAt("guitar", "lap"), on: region("thighFrontLeft"), during: actingDuring("start", "end") },
      ],
    }),
    workCase({
      name: "handling-play-guitar-strap",
      props: [
        // The body of the guitar lies across the belly, its front ahead, under the ends of the strap.
        { ...guitar(), worn: { subject: "a", bone: "chest", offset: socialActCase.at(-0.08, -0.14, 0.17, 90, X) } },
        {
          ...socialActCase.loose("strap", AutoMovieArchetypeInstrumentAccessory.create({
            location: LOCATION, id: "strap", kind: "guitarStrap", ...AutoMovieArchetypeInstrumentAccessory.REFERENCE.guitarStrap,
          }), socialActCase.at(0, 0, 0)),
          mate: {
            type: "contact", wearer: "a", bone: "chest", region: "shoulderLeft", site: "shoulder",
            // The arch of the strap goes down before and behind the shoulder, its width across.
            offset: socialActCase.at(0, 0, 0, 90),
          },
        },
      ],
      play: AutoMovieMotionHumanHandling.play({
        ...CHORD, support: { type: "strap", strap: "strap", side: "left", shoulder: "shoulder" },
      }),
      promises: [
        ...strummed(),
        { type: "contact", part: "chest", kind: "bear", with: "strap", open: true, during: actingDuring("start", "end") },
        { type: "stays", point: siteAt("strap", "shoulder"), on: region("shoulderLeft"), during: actingDuring("start", "end") },
        { type: "end", base: "standing" },
      ],
    }),
  ];
}

/** Seconds between the first string of the strum and the second. */
const CROSSING = 0.06;

/** The fourth fret of the third string and the fifth of the second, under two fingers of the left hand. */
const FINGERED = [
  { pitch: 59, digit: "indexTip", tip: "indexTipLeft", string: "string3", fret: "fret4" },
  { pitch: 64, digit: "middleTip", tip: "middleTipLeft", string: "string2", fret: "fret5" },
] as const;

const CHORD: IAutoMovieMotionHumanInstrumentPassage & { duration: number } = {
  instrument: {
    type: "fretted", fretPrefix: "fret", prop: "guitar", frets: 20, stop: "left", sound: "strum",
    strings: [64, 59, 55, 50, 45, 40].map((pitch, i) => ({ site: `string${i + 1}`, pitch })),
  },
  duration: 1.8,
  strums: [{ time: 0.8, start: 0.7, end: 1.05 }],
  notes: FINGERED.map(({ pitch, digit, string: site }, i) => ({
    pitch, digit, side: "left", time: 0.8, duration: 0.42, fretTiming: { site, stop: 0.58, sound: 0.8 + CROSSING * i },
  })),
};

/** Both strings are stopped at their frets as the right hand goes down across them. */
function strummed(): readonly IMotionFeaturePromise[] {
  const sounded = { type: "after", of: actingEvent("press1"), seconds: CROSSING } as const;
  return [
    actingOrder("play", "press1"),
    ...FINGERED.flatMap(({ tip, string, fret }): readonly IMotionFeaturePromise[] => {
      const during = { type: "between", from: actingEvent("press1"), to: sounded } as const;
      return [
        { type: "meet", a: region(tip), b: siteAt("guitar", string), on: "surface", during },
        // The fret runs across the neck, which is 5 cm wide.
        { type: "apart", a: region(tip), b: siteAt("guitar", fret), maximum: 0.03, during },
      ];
    }),
    {
      type: "travel", point: region("handBackRight"), from: actingEvent("press1"),
      to: { type: "after", of: actingEvent("press1"), seconds: 0.25 }, along: UP, maximum: -SITE,
    },
    { type: "contact", part: "rightHand", kind: "grip", with: "guitar", open: false, during: actingAt("press1") },
  ];
}

function guitar(): IAutoMovieMotionPerformance.IProp {
  return socialActCase.loose("guitar", AutoMovieArchetypeGuitar.create({
    location: LOCATION, id: "guitar", bodyLength: 0.508, bodyWidth: 0.397, bodyDepth: 0.124, mass: 1.93,
    neckThickness: 0.022, head: 0.19, headWidthRatio: 1.6,
  }, 1), socialActCase.at(0, 0, 0));
}
