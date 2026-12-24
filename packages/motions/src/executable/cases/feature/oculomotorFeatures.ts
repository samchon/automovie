import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanOculomotor as Eyes } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanOculomotor";
import { actingCase, actingEvent, actingRests, actingShows, actingSpares } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A blink closes both lids and opens them, a double blink and a flutter close
 * them again, a wink closes one eye only, and a saccade brings the eyes onto a
 * target with the head following, left still or returning.
 */
export function oculomotorFeatures(): readonly IMotionFeatureCase[] {
  return [
    actingCase("oculomotor-blink-natural", Eyes.blink(Eyes.BLINKS.natural), [
      actingShows("eyeBlinkLeft", "blink1Shut", 0.9),
      actingShows("eyeBlinkRight", "blink1Shut", 0.9),
      actingRests("eyeBlinkLeft", "end"),
    ]),
    // A deliberate blink over eyes that blink and hold still on their own.
    actingCase("oculomotor-blink-living", Eyes.blink(Eyes.BLINKS.natural), [
      actingShows("eyeBlinkLeft", "blink1Shut", 0.9),
    ], [{ type: "eyes", blinkRate: 15, fixationScan: "still" }]),
    actingCase("oculomotor-blink-slow", Eyes.blink(Eyes.BLINKS.slow), [
      actingShows("eyeBlinkLeft", "blink1Open", 0.9),
      actingRests("eyeBlinkLeft", "end"),
    ]),
    actingCase("oculomotor-blink-double", Eyes.blink(Eyes.BLINKS.double), [
      actingShows("eyeBlinkLeft", "blink2Shut", 0.9),
      actingRests("eyeBlinkLeft", "blink1Gap"),
    ]),
    actingCase("oculomotor-blink-flutter", Eyes.blink(Eyes.BLINKS.flutter), [
      actingShows("eyeBlinkLeft", "blink3Shut", 0.6),
      { type: "show", channel: "eyeBlinkLeft", maximum: 0.75, during: { type: "at", instants: [actingEvent("blink1Shut")] } },
      actingRests("eyeBlinkLeft", "end"),
    ]),
    actingCase("oculomotor-wink", Eyes.blink({ ...Eyes.BLINKS.wink, side: "left" }), [
      actingShows("eyeBlinkLeft", "blink1Shut", 0.9),
      actingShows("cheekSquintLeft", "blink1Shut", 0.4),
      { type: "show", channel: "eyeBlinkRight", maximum: 0.2, during: { type: "at", instants: [actingEvent("blink1Shut")] } },
      actingSpares("cheekSquintRight", "blink1Shut"),
    ]),
    saccadeCase("eye-only", Eyes.saccade({ mode: "eyeOnly", target: TARGET, hold: 1, back: 0.4 }), [
      ...aimedAt("back"),
      still("head", "twist"),
    ]),
    saccadeCase("eye-lead-head", Eyes.saccade({
      mode: "eyeLeadHead", target: TARGET, hold: 1.5, back: 0.6, blink: Eyes.BLINKS.natural,
    }), [
      ...aimedAt("back"),
      actingShows("eyeBlinkLeft", "blink1Shut", 0.9),
    ]),
    saccadeCase("glimpse", Eyes.saccade({
      mode: "glimpseAndReturn", target: TARGET, hold: 0.6, back: 0.4, rest: 0.6,
    }), [
      ...aimedAt("back"),
      { type: "order", instants: [actingEvent("back"), actingEvent("end")] },
    ]),
  ];
}

/** A place a step ahead and to the left, at eye height. */
const PLACE: IAutoMovieVector3 = { x: 1.2, y: 1.55, z: 2 };

const TARGET = {
  type: "world",
  transform: { position: PLACE, rotation: { x: 0, y: 0, z: 0, w: 1 } },
} as const;

function saccadeCase(
  mode: string,
  play: ReturnType<typeof Eyes.saccade>,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return actingCase(`oculomotor-saccade-${mode}`, play, promises);
}

function aimedAt(event: string): IMotionFeaturePromise[] {
  return (["leftEye", "rightEye"] as const).map((bone): IMotionFeaturePromise => ({
    type: "aim",
    bone,
    at: { type: "world", point: PLACE },
    during: { type: "at", instants: [actingEvent(event)] },
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE_ATTITUDE,
  }));
}

/** A joint keeps the attitude the film opened in. */
function still(
  bone: "head",
  axis: IMotionFeaturePromise.IBend["axis"],
): IMotionFeaturePromise {
  return {
    type: "bend",
    bone,
    axis,
    since: { type: "film", bound: "start" },
    during: { type: "between", from: actingEvent("start"), to: actingEvent("end") },
    minimum: -0.5,
    maximum: 0.5,
  };
}
