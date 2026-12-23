import { AutoMovieArchetypeHat, AutoMovieArchetypeUmbrella } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import { AutoMovieMotionHumanWeather as Weather } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { acting, inHand, work, worn } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/weatherFixtures.ts", line: 1, column: 1,
};

/** Three metres straight ahead. */
const ROUTE = { to: { x: 0, y: 0, z: 3 } } as const;

/** Seven metres straight ahead, long enough for what happens on the way. */
const LONG_ROUTE = { to: { x: 0, y: 0, z: 7 } } as const;

/** People under umbrellas, in the cold, in the heat and in the wind. */
export function weatherFixtures(): readonly MotionFixture[] {
  return [...umbrellas(), ...cold(), acting(act("ventCollar", { ...Weather.HOT_COLLAR, side: "right", approach: 0.4 })), ...wind()];
}

function umbrellas(): readonly MotionFixture[] {
  const umbrella = (open: boolean) => inHand(
    "umbrella", AutoMovieArchetypeUmbrella.create({ location: LOCATION, id: "umbrella", gripDiameter: 0.032, open }, 1), "right", "grip",
    open ? undefined : { runner: 0 },
  );
  return [
    work({
      props: [umbrella(false)],
      play: act("umbrellaCycle", {
        stage: "open", umbrella: "umbrella", hand: "right", travel: 0.23, hold: 0.6,
        seconds: { bring: 0.7, take: 0.5, slide: 0.7, settle: 0.2, withdraw: 0.5, raise: 0.8 },
      }),
    }),
    work({
      props: [umbrella(true)],
      play: act("umbrellaCycle", {
        stage: "carry", umbrella: "umbrella", hand: "right", on: { type: "walk", route: ROUTE }, rain: { azimuth: 0, degrees: 15 },
      }),
    }),
    work({
      props: [umbrella(true)],
      play: act("umbrellaCycle", {
        stage: "carry", umbrella: "umbrella", hand: "right", on: { type: "stand", hold: 2 }, rain: { azimuth: 60, degrees: 20 },
      }),
    }),
    work({
      props: [umbrella(false)],
      play: act("umbrellaCycle", {
        stage: "shakeDry", umbrella: "umbrella", hand: "right", count: 3, seconds: { lower: 0.8, shake: 1.2, back: 0.8 },
      }),
    }),
  ];
}

function cold(): readonly MotionFixture[] {
  return [
    acting(act("coldShiverAndWarm", { ...Weather.WARMING.hugTorso, hold: 8 })),
    acting(act("coldShiverAndWarm", { ...Weather.WARMING.warmHands, hold: 8 })),
    work({ play: act("coldShiverAndWarm", { ...Weather.WARMING.hunchedWalk, route: LONG_ROUTE }),
    }),
  ];
}

function wind(): readonly MotionFixture[] {
  const gust = { after: 0.8, rise: 0.3, hold: 0.5, fall: 0.5, newtons: 30, knees: 25 } as const;
  return [
    work({
      play: act("braceAgainstWind", {
        azimuth: 0, newtons: 50, on: { type: "stand", hold: 4 }, carriage: Weather.WINDS.head, coat: { side: "left", region: "sternum" },
        lift: 0.05, gusts: [{ ...gust, name: "gust", step: { side: "right", out: 0.3, ahead: -1, stay: 0.02 } }],
      }),
    }),
    work({
      props: [worn("hat", AutoMovieArchetypeHat.create({
        location: LOCATION, id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14,
      }, 1), "head", "crown")],
      play: act("braceAgainstWind", {
        azimuth: 90, newtons: 40, on: { type: "walk", route: LONG_ROUTE }, carriage: Weather.WINDS.side,
        hat: { prop: "hat", site: "crownTop", side: "right" }, gusts: [{ ...gust, name: "gust" }],
      }),
    }),
  ];
}
