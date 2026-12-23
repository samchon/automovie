import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { STICK_FIH_SOURCE } from "./STICK_FIH_SOURCE";
import { STICK_IIHF_SOURCE } from "./STICK_IIHF_SOURCE";
import { STICK_MCC_SOURCE } from "./STICK_MCC_SOURCE";
import { STICK_SIXES_SOURCE } from "./STICK_SIXES_SOURCE";

type Dimension = AutoMovieArchetypeStick.Dimension;

const WEIGHT = authoredLimit<Dimension>("kg", "Weighed stick");

/** At most what a rule allows, and more than nothing. */
const atMost = (
  maximum: number,
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  ...ruleLimit<Dimension>("m", 0, maximum, source),
  open: "minimum",
});

/** At least what a rule asks for. */
const atLeast = (
  minimum: number,
  source: string,
): IAutoMovieModelLimit<Dimension> =>
  ruleLimit<Dimension>("m", minimum, null, source);

/** From flat to a stated end, both allowed. */
const upTo = (
  maximum: number | null,
  source: string,
): IAutoMovieModelLimit<Dimension> =>
  ruleLimit<Dimension>("m", 0, maximum, source);

/** What a sport's rule or the stick's own form allows of a size, by stick. */
export const STICK_LIMITS: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>
  >
> = {
  iceHockey: {
    mass: WEIGHT,
    length: atMost(1.63, STICK_IIHF_SOURCE),
    reach: atMost(0.32, STICK_IIHF_SOURCE),
    width: atMost(0.03, STICK_IIHF_SOURCE),
    depth: atMost(0.025, STICK_IIHF_SOURCE),
    bladeThickness: authoredLimit("m", "Measured blade thickness"),
    // A blade that leaves its heel straight and ends this far ahead lies at most
    // a quarter as far off the line from its heel to its toe.
    curve: upTo(
      0.076,
      "IIHF Official Rule Book 2023/24, Rule 10.1, a curve at most 1.9 cm deep between the heel and the toe (https://www.jaakiekkokirja.fi/digijulkaisut/icehockeyrules2023-2024/36/)",
    ),
    lie: {
      required: true,
      minimum: 90,
      maximum: 180,
      open: "maximum",
      unit: "degrees",
      source: "A shaft stands on the blade's heel or leans away from the toe.",
    },
  },
  fieldHockey: {
    mass: {
      ...WEIGHT,
      maximum: 0.737,
      source: "FIH Rules of Hockey, stick weight up to 737 g",
    },
    length: atMost(1.05, STICK_FIH_SOURCE),
    head: atMost(0.1, STICK_FIH_SOURCE),
    width: atMost(0.051, STICK_FIH_SOURCE),
    toeLength: authoredLimit("m", "Measured head from heel to toe"),
    gauge: atMost(0.051, STICK_FIH_SOURCE),
  },
  lacrosse: {
    mass: WEIGHT,
    depth: authoredLimit("m", "Measured crosse shaft diameter"),
    head: atLeast(0.254, STICK_SIXES_SOURCE),
    width: atLeast(0.15, STICK_SIXES_SOURCE),
  },
  cricketBat: {
    mass: WEIGHT,
    handleDiameter: authoredLimit("m", "Measured handle diameter"),
    length: atMost(0.9652, STICK_MCC_SOURCE),
    width: atMost(0.108, STICK_MCC_SOURCE),
    depth: atMost(0.067, STICK_MCC_SOURCE),
    edge: atMost(0.04, STICK_MCC_SOURCE),
    camber: upTo(null, "A face is flat or rounded."),
    bow: upTo(null, "A blade is straight or bowed forward at its ends."),
  },
};
