import { AutoMovieArchetypeHat, AutoMovieArchetypeUmbrella } from "@automovie/archetypes";

import { faceFrame } from "../../../internal/gesture/faceFrame";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanWeather as Weather } from "../../../templates/everyday/tasks/AutoMovieMotionHumanWeather";
import { donned } from "../internal/donned";
import { socialActCase } from "../internal/socialActCase";
import { actingApart, actingAt, actingBends, actingCase, actingDuring, actingEvent, actingMeets, actingMoves, actingOrder, actingPast, actingReturns, actingShows } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { AHEAD, goesTo, gripsOn, region, siteAt, still as standsStill, UP, workCase } from "./workCase";

const LOCATION = here();

/** From the bearing reached to the bearing left. */
const CARRIED = actingDuring("carried", "carriedEnd");

/** Three metres straight ahead. */
const ROUTE = { to: { x: 0, y: 0, z: 3 } } as const;

/** Seven metres straight ahead, long enough for what happens on the way. */
const LONG_ROUTE = { to: { x: 0, y: 0, z: 7 } } as const;

/** People under umbrellas, in the cold, in the heat and in the wind. None has been played yet. */
export function weatherFeatures(): readonly IMotionFeatureCase[] {
  return [...umbrellas(), ...cold(), heat(), ...wind()];
}

function umbrellas(): readonly IMotionFeatureCase[] {
  const umbrella = (open: boolean) => socialActCase.inHand(
    "umbrella", AutoMovieArchetypeUmbrella.create({ location: LOCATION, id: "umbrella", gripDiameter: 0.032, open }, 1), "right", "grip",
    open ? undefined : { runner: 0 },
  );
  const overhead: IMotionFeatureCase["promises"][number] =
    { type: "past", point: siteAt("umbrella", "canopy"), of: region("crown"), along: UP, during: CARRIED, minimum: 0.1 };
  return [
    workCase({
      name: "weather-umbrella-open", props: [umbrella(false)],
      play: Weather.umbrellaCycle({
        stage: "open", umbrella: "umbrella", hand: "right", travel: 0.23, hold: 0.6,
        seconds: { bring: 0.7, take: 0.5, slide: 0.7, settle: 0.2, withdraw: 0.5, raise: 0.8 },
      }),
      promises: [
        actingOrder("ready", "runnerHeld", "opened", "runnerLeft", "raised"),
        gripsOn("right", "umbrella", "grip", "ready", "raised"),
        gripsOn("left", "umbrella", "runner", "runnerHeld", "runnerLeft"),
        // The runner goes up the shaft and the umbrella does not go with it.
        goesTo("umbrella", "runner", "runnerHeld", "opened", undefined, 0.2), standsStill("umbrella", "grip", "runnerHeld", "opened"),
        { type: "past", point: siteAt("umbrella", "grip"), of: region("sternum"), along: UP, during: actingAt("raised"), minimum: 0 },
      ],
    }),
    // The runner comes back to its own zero by a joint and a site stated by name.
    workCase({
      name: "weather-umbrella-close", props: [umbrella(true)],
      play: Weather.umbrellaCycle({
        stage: "close", umbrella: "umbrella", hand: "right", runner: { articulation: "runner", handle: "runner" }, hold: 0.6,
        seconds: { bring: 0.7, take: 0.5, slide: 0.7, settle: 0.2, withdraw: 0.5, raise: 0.8 },
      }),
      promises: [
        actingOrder("ready", "runnerHeld", "closed", "runnerLeft", "lowered"),
        gripsOn("right", "umbrella", "grip", "ready", "lowered"), gripsOn("left", "umbrella", "runner", "runnerHeld", "runnerLeft"),
        goesTo("umbrella", "runner", "runnerHeld", "closed", undefined, 0.2), standsStill("umbrella", "grip", "runnerHeld", "closed"),
        { type: "past", point: region("sternum"), of: siteAt("umbrella", "grip"), along: UP, during: actingAt("lowered"), minimum: 0 },
      ],
    }),
    workCase({
      name: "weather-umbrella-walk", props: [umbrella(true)],
      play: Weather.umbrellaCycle({
        stage: "carry", umbrella: "umbrella", hand: "right", on: { type: "walk", route: ROUTE }, rain: { azimuth: 0, degrees: 15 },
      }),
      promises: [
        overhead, gripsOn("right", "umbrella", "grip", "carried", "carriedEnd"),
        actingMoves("sternum", "start", "end", { minimum: 2.7 }),
      ],
    }),
    workCase({
      name: "weather-umbrella-stand", props: [umbrella(true)],
      play: Weather.umbrellaCycle({
        stage: "carry", umbrella: "umbrella", hand: "right", on: { type: "stand", hold: 2 }, rain: { azimuth: 60, degrees: 20 },
      }),
      promises: [
        overhead, gripsOn("right", "umbrella", "grip", "carried", "carriedEnd"),
        // The rain comes from the left, so the canopy is left of the hand that holds it.
        {
          type: "past", point: siteAt("umbrella", "canopy"), of: siteAt("umbrella", "grip"),
          along: { x: 1, y: 0, z: 0 }, during: CARRIED, minimum: 0.1,
        },
      ],
    }),
    workCase({
      name: "weather-umbrella-shake", props: [umbrella(false)],
      play: Weather.umbrellaCycle({
        stage: "shakeDry", umbrella: "umbrella", hand: "right", count: 3, seconds: { lower: 0.8, shake: 1.2, back: 0.8 },
      }),
      promises: [
        actingOrder("shaken", "flick1", "flick2", "flick3"), gripsOn("right", "umbrella", "grip", "start", "end"),
        { type: "travel", point: siteAt("umbrella", "grip"), from: actingEvent("shaken"), to: actingEvent("flick1"), along: UP, minimum: 0.02 },
        ...actingReturns(siteAt("umbrella", "grip"), ["flick1", "flick2", "flick3"], UP, 0.02),
        { type: "end", base: "standing" },
      ],
    }),
  ];
}

function cold(): readonly IMotionFeatureCase[] {
  const rubbed = actingDuring("rubHeld", "rubLeave");
  return [
    actingCase("weather-cold-hug", Weather.coldShiverAndWarm({ ...Weather.WARMING.hugTorso, hold: 8 }), [
      actingOrder("carried", "carriedEnd"),
      actingApart("palmLeft", "upperArmRight", actingAt("carried"), { maximum: 0.12 }),
      actingApart("palmRight", "upperArmLeft", actingAt("carried"), { maximum: 0.12 }),
      ...still(),
    ]),
    actingCase("weather-cold-hands", Weather.coldShiverAndWarm({ ...Weather.WARMING.warmHands, hold: 8 }), [
      actingOrder("carried", "rubHeld", "rubLeave", "breatheHeld", "breatheLeave", "carriedEnd"),
      actingApart("palmLeft", "palmRight", rubbed, { maximum: 0.12 }),
      actingApart("palmLeft", "mouth", actingAt("breatheHeld"), { maximum: 0.2 }),
      ...still(),
    ]),
    workCase({
      name: "weather-cold-walk", play: Weather.coldShiverAndWarm({ ...Weather.WARMING.hunchedWalk, route: LONG_ROUTE }),
      promises: [
        actingOrder("carried", "shiverHeld", "shiverAgainHeld", "carriedEnd"),
        actingMeets("palmLeft", "upperArmRight", actingAt("carried")),
        actingMoves("sternum", "start", "end", { minimum: 6.7 }),
      ],
    }),
  ];
}

function heat(): IMotionFeatureCase {
  const { pullMetres, chinDegrees } = Weather.HOT_COLLAR;
  return actingCase("weather-vent-collar", Weather.ventCollar({ ...Weather.HOT_COLLAR, side: "right", approach: 0.4 }), [
    actingOrder("stroke", "pulse1", "pulse2", "pulse3", "strokeEnd"),
    actingMeets("indexPadRight", "sternum", actingAt("stroke", "strokeEnd")),
    actingApart("indexPadRight", "sternum", actingAt("pulse1", "pulse2", "pulse3"), { minimum: pullMetres - 0.003, maximum: pullMetres + 0.003 }),
    actingBends("head", "flexion", "stroke", -chinDegrees), actingShows("mouthPucker", "stroke", 0.3),
    ...still(),
  ]);
}

function wind(): readonly IMotionFeatureCase[] {
  const gust = { after: 0.8, rise: 0.3, hold: 0.5, fall: 0.5, newtons: 30, knees: 25 } as const;
  return [
    workCase({
      name: "weather-wind-stand",
      play: Weather.braceAgainstWind({
        azimuth: 0, newtons: 50, on: { type: "stand", hold: 4 }, carriage: Weather.WINDS.head, coat: { side: "left", region: "sternum" },
        lift: 0.05, gusts: [{ ...gust, name: "gust", step: { side: "right", out: 0.3, ahead: -1, stay: 0.02 } }],
      }),
      promises: [
        actingOrder("carried", "gust", "gustHeld", "gustLeave", "gustEnd", "carriedEnd"),
        actingPast("sternum", "ahead", "hipLeft", CARRIED, 0.05),
        actingMoves("soleRight", "gust", "gustHeld", { minimum: 0.1 }),
        actingMoves("soleLeft", "start", "end", { maximum: 0.01 }),
        { type: "meet", a: region("palmLeft"), b: region("sternum"), during: actingAt("carried") },
      ],
    }),
    workCase({
      name: "weather-wind-walk",
      props: [socialActCase.inHand("hat", AutoMovieArchetypeHat.create({
        location: LOCATION, id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14,
      }, 1), "right", "hold")],
      before: [donned("hat", "right", { type: "site", site: "crown" }, faceFrame("crown", UP, AHEAD))],
      play: Weather.braceAgainstWind({
        azimuth: 90, newtons: 40, on: { type: "walk", route: LONG_ROUTE }, carriage: Weather.WINDS.side,
        hat: { prop: "hat", site: "crownTop", side: "right" }, gusts: [{ ...gust, name: "gust" }],
      }),
      promises: [
        { type: "apart", a: region("palmRight"), b: siteAt("hat", "crownTop"), during: actingAt("carried"), maximum: 0.05 },
        actingOrder("carried", "gustHeld", "carriedEnd"),
        // The body leans to the side the wind comes from.
        actingPast("sternum", "left", "abdomen", actingAt("gustHeld"), 0.01),
        actingMoves("sternum", "start", "end", { minimum: 6.7 }),
      ],
    }),
  ];
}

function still(): IMotionFeatureCase["promises"] {
  return (["soleLeft", "soleRight"] as const).map((sole) => actingMoves(sole, "start", "end", { maximum: 0.01 }));
}
