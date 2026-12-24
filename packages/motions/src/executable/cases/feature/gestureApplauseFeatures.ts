import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanGestureApplause as Applause } from "../../../templates/expression/expressive/AutoMovieMotionHumanGestureApplause";
import { HAND_BREADTHS } from "../internal/bodyLengths";
import { digitPromises } from "../internal/digitPromises";
import { facePromises } from "../internal/facePromises";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import {
  actingApart, actingAt, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast,
  actingRises, actingSeatedCase,
} from "./actingCase";

/** The palms meet, the fists pump and the feet leave the floor as often and as high as asked. */
export function gestureApplauseFeatures(): readonly IMotionFeatureCase[] {
  return [...clapping(), ...cheering(), ...pumping(), ...rubbing()];
}

/** The palms meet once in each cycle and are apart again when it is over, by so many breadths of the hand. */
function clapping(): readonly IMotionFeatureCase[] {
  const claps = (
    name: string, count: number, cycle: number, wide: number, play: Parameters<typeof actingCase>[1],
    more: readonly IMotionFeaturePromise[] = [],
  ): IMotionFeatureCase => {
    const names: readonly string[] = numbered("clap", count);
    return actingCase(name, play, [
      actingOrder("stroke", ...names, "strokeEnd"),
      ...names.map((clap) => actingMeets("palmLeft", "palmRight", actingAt(clap))),
      actingApart("palmLeft", "palmRight", actingAt("stroke", "strokeEnd"), { minimum: wide, per: HAND_BREADTHS }),
      ...names.slice(1).map((clap, i): IMotionFeaturePromise => ({
        type: "last", from: actingEvent(names[i]!), to: actingEvent(clap), minimum: cycle - CLOCK, maximum: cycle + CLOCK,
      })),
      ...more,
    ]);
  };
  const { polite, enthusiastic, single } = Applause.CLAPS;
  return [
    claps("gesture-clap-polite", polite.repeat.count, polite.repeat.cycle, 0.9, Applause.clap({
      ...polite, striking: "right", approach: 0.4,
    }), [actingPast("shoulderRight", "above", "palmRight", actingAt("clap1"))]),
    claps("gesture-clap-enthusiastic", enthusiastic.repeat.count, enthusiastic.repeat.cycle, 0.9, Applause.clap({
      ...enthusiastic, striking: "left", approach: 0.4,
    }), facePromises(enthusiastic.body.face, actingAt("clap1"))),
    claps("gesture-clap-single", single.repeat.count, single.repeat.cycle, 0.9, Applause.clap({
      ...single, striking: "right", approach: 0.4,
    }), facePromises(single.body.face, actingAt("clap1"))),
    // Places of the author's own take the clap over the head.
    claps("gesture-clap-overhead", polite.repeat.count, polite.repeat.cycle, 0.9, Applause.clap({
      ...polite, striking: "right", approach: 0.6,
      places: {
        waits: { from: { region: "crown" }, out: 0.5, up: 0.4, ahead: 0.2 },
        struck: { from: { region: "crown" }, out: 0.05, up: 0.45, ahead: 0.2 },
        opens: { from: { region: "crown" }, out: 0.5, up: 0.5, ahead: 0.2 },
      },
    }), [actingPast("palmLeft", "above", "crown", actingAt("clap1"), { minimum: 0.9, per: HAND_BREADTHS })]),
    claps("gesture-clap-slow", Applause.SLOW_CLAP.repeat.count, Applause.SLOW_CLAP.repeat.cycle, 2.8, Applause.slowClap({
      ...Applause.SLOW_CLAP, striking: "right", approach: 0.6,
    })),
  ];
}

/** Both fists are over the head at each pump and lower between, over a dip, a hop or the seat the performer keeps. */
function cheering(): readonly IMotionFeatureCase[] {
  const raised = (...events: string[]): readonly IMotionFeaturePromise[] => (["Left", "Right"] as const).map((side) =>
    actingPast(`palm${side}`, "above", "crown", actingAt(...events)));
  const { bouncing, hopping } = Applause.CHEERS;
  return [
    actingCase("gesture-cheer-bouncing", Applause.cheer({ ...bouncing, approach: 0.4 }), [
      actingOrder("raised", "drop1", "pump1", "drop2", "pump2", "cheered"),
      ...raised("raised", "pump1", "pump2", "cheered"),
      actingRises("palmLeft", "raised", "drop1", { maximum: -1.35, per: HAND_BREADTHS }),
      actingRises("palmRight", "raised", "drop1", { maximum: -1.35, per: HAND_BREADTHS }),
      {
        type: "travel", measure: "height", point: { type: "joint", bone: "hips" }, from: actingEvent("raised"),
        to: actingEvent("drop1"), minimum: -bouncing.dip - SITE, maximum: -bouncing.dip + SITE,
      },
      ...(["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
        type: "contact", part, kind: "plant", open: true, during: actingDuring("start", "end"),
      })),
      { type: "end", base: "standing" },
    ]),
    actingCase("gesture-cheer-hopping", Applause.cheer({ ...hopping, approach: 0.5 }), [
      actingOrder("raised", "drop1", "pump1", "landed", "landedLeave", "drop2", "pump2", "cheered"),
      ...raised("raised", "pump1", "pump2", "cheered"),
      {
        type: "height", bones: ["leftFoot", "rightFoot", "leftToes", "rightToes"], minimum: 0,
        during: { type: "at", instants: [{ type: "share", from: actingEvent("pump1"), to: actingEvent("landed"), share: 0.5 }] },
      },
      {
        // The body falls freely from its peak, so it is up for twice the fall from the apex: 2 sqrt(2 h / g).
        type: "last", from: actingEvent("pump1"), to: actingEvent("landed"),
        minimum: 2 * Math.sqrt((2 * hopping.hop.apex) / 9.80665) - CLOCK,
        maximum: 2 * Math.sqrt((2 * hopping.hop.apex) / 9.80665) + CLOCK,
      },
      // Down again, the body dips with the second drop.
      {
        type: "travel", measure: "height", point: { type: "joint", bone: "hips" }, from: actingEvent("landedLeave"),
        to: actingEvent("drop2"), minimum: -hopping.dip - SITE, maximum: -hopping.dip + SITE,
      },
      { type: "end", base: "standing" },
    ]),
    actingSeatedCase("gesture-cheer-seated", Applause.cheer({
      count: 2, drop: 0.2, drive: 0.18, hold: 0.5, approach: 0.4, body: bouncing.body,
    }), [
      actingOrder("raised", "drop1", "pump1", "drop2", "pump2", "cheered"),
      ...raised("raised", "pump1", "pump2", "cheered"),
      actingRises("palmLeft", "raised", "drop1", { maximum: -1.35, per: HAND_BREADTHS }),
      { type: "travel", point: { type: "joint", bone: "hips" }, from: actingEvent("raised"), to: actingEvent("drop1"), maximum: SITE },
      { type: "end", base: "seated" },
    ]),
  ];
}

function pumping(): readonly IMotionFeatureCase[] {
  return [pumped(), actingCase("gesture-fist-pump-overhead", Applause.fistPump({
    ...Applause.FIST_PUMP, side: "left", approach: 0.4,
    at: { from: { region: "crown" }, out: 0.9, up: 0.9, ahead: 0.2 }, to: { from: { side: "shoulder" }, out: 0.5, up: 0.3, ahead: 0.7 },
  }), [
    // The author's fist comes down from over the head to the height of the shoulder.
    actingPast("palmLeft", "above", "crown", actingAt("stroke", "strokeEnd"), { minimum: 0.6, per: HAND_BREADTHS }),
    actingPast("crown", "above", "palmLeft", actingAt("pulled1"), { minimum: 0.6, per: HAND_BREADTHS }),
    actingPast("palmLeft", "above", "shoulderLeft", actingAt("pulled1")),
  ])];
}

function pumped(): IMotionFeatureCase {
  return actingCase("gesture-fist-pump", Applause.fistPump({ ...Applause.FIST_PUMP, side: "right", approach: 0.4 }), [
    actingOrder("stroke", "pulled1", "strokeEnd", "strokeLeave"),
    actingRises("wristRight", "stroke", "pulled1", { maximum: -1.35, per: HAND_BREADTHS }),
    actingRises("wristRight", "pulled1", "strokeEnd", { minimum: 1.35, per: HAND_BREADTHS }),
    ...digitPromises("right", "fist", actingAt("stroke", "pulled1")),
    still("right"),
  ]);
}

/** The palms stay on each other while each slides along the other. */
function rubbing(): readonly IMotionFeatureCase[] {
  const { anticipation } = Applause.RUBS;
  const low = actingCase("gesture-rub-hands-low", Applause.rubHands({ ...anticipation, over: "left", approach: 0.4, at: { up: -0.6 } }), [
    actingApart("palmLeft", "palmRight", actingDuring("stroke", "strokeEnd"), { maximum: anticipation.slide + SITE }),
    // The author has them rubbed before the belly.
    actingPast("chestLeft", "above", "palmLeft", actingDuring("stroke", "strokeEnd"), { minimum: 0.6, per: HAND_BREADTHS }),
  ]);
  return [low, ...(["warmth", "anticipation", "scheming"] as const).map((manner, i) => {
    const over: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
    const { form, slide, repeat } = Applause.RUBS[manner];
    const upper = sided("palm", over);
    const lower = sided("palm", AutoMovieMotionHumanSide.other(over));
    return actingCase(`gesture-rub-hands-${manner}`, Applause.rubHands({
      ...Applause.RUBS[manner], over, approach: 0.4,
    }), [
      actingOrder("stroke", "strokeEnd"),
      // The palms are pressed together, never farther apart than the slide.
      {
        type: "apart", a: { type: "region", region: upper }, b: { type: "region", region: lower },
        during: actingDuring("stroke", "strokeEnd"), maximum: slide + SITE,
      },
      {
        type: "apart", a: { type: "region", region: upper }, b: { type: "region", region: lower },
        during: actingAt("stroke"), minimum: slide - SITE,
      },
      {
        // At the far end of the first rub the upper hand has gone over to the fingers of the other.
        type: "travel", point: { type: "region", region: upper }, from: actingEvent("stroke"), minimum: slide / 2,
        to: { type: "share", from: actingEvent("stroke"), to: actingEvent("strokeEnd"), share: 1 / (2 * repeat.count) },
      },
      form === "mouth" ? actingApart("mouth", upper, actingAt("stroke"), { maximum: 2.2, per: HAND_BREADTHS })
        : actingPast("chin", "above", upper, actingAt("stroke")),
      ...facePromises(Applause.RUBS[manner].body.face, actingAt("stroke")),
    ]);
  })];
}

function numbered(name: string, count: number): readonly string[] {
  return Array.from({ length: count }, (_, i) => `${name}${i + 1}`);
}

function still(side: AutoMovieHumanSide): IMotionFeaturePromise {
  return actingMoves(sided("palm", AutoMovieMotionHumanSide.other(side)), "start", "stroke", { maximum: 0.65, per: HAND_BREADTHS });
}

const { FILM_SITE: SITE } = AutoMovieGeometryFilmToleranceOperations;

/** Seconds a clock reading may differ by. */
const CLOCK: number = Math.sqrt(Number.EPSILON);
