import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanPair,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { completeHumanMeasures } from "../model/completeHumanMeasures";
import type { HumanMeasureName } from "./HumanMeasureName";
import { estimateHumanMeasures } from "./estimateHumanMeasures";
import { normalQuantile } from "./normalQuantile";

/**
 * Complete a person from a few measures. The body states each of them, and beside them those
 * of `BODY`, each at its most likely value. Head, hands and feet are completed by the law that
 * completes those of every Human. With no measure the person is the average one of its sex.
 */
export function createHumanPerson(
  { sex, measures, percentiles, massKg, apart = 0 }: AutoMovieHumanParameters.IRecord,
): AutoMovieHumanParameters.IPerson {
  const known: Partial<Record<HumanMeasureName, number>> = { ...measures };
  for (
    const [name, share] of
    Object.entries(percentiles ?? {}) as [HumanMeasureName, number][]
  ) {
    if (!(0 < share && share < 1)) {
      throw new RangeError(
        `createHumanPerson: percentile share for ${name} must lie in (0, 1); got ${String(share)}.`,
      );
    }
    const { value, deviation } = estimateHumanMeasures(known, sex, undefined, undefined, [name])[name];
    known[name] = value + normalQuantile(share) * deviation;
  }
  const estimate: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(
    known,
    sex,
  );
  function likely(name: HumanMeasureName): number {
    return estimate[name].value;
  }

  const anatomy: IAutoMovieHumanBodyAnatomy = { sex };
  for (const name of new Set<string>([...BODY, ...Object.keys(known)]))
    if (Object.hasOwn(estimate, name) && !ELSEWHERE.has(name))
      anatomy[name as HumanMeasureName & keyof IAutoMovieHumanBodyAnatomy] =
        likely(name as HumanMeasureName);

  const hand = {
    handLength: likely("handLength"),
    handBreadth: likely("handBreadth"),
    ...(known.palmLength === undefined ? {} : { palmLength: known.palmLength }),
  };
  const foot = {
    footLength: likely("footLength"),
    footBreadth: likely("footBreadth"),
    ankleHeight: likely("ankleHeight"),
  };
  const { head, extremities: { hands, feet } }: ReturnType<typeof completeHumanMeasures> = completeHumanMeasures(
    {
      body: { anatomy },
      head: {
        length: likely("headLength"),
        cephalicIndex: (100 * likely("headBreadth")) / likely("headLength"),
        circumference: likely("headCircumference"),
        faceWidth: likely("faceWidth"),
      },
      extremities: {
        hands: { left: hand, right: hand },
        feet: { left: foot, right: foot },
      },
    },
  );
  return {
    massKg: massKg ?? likely("mass"),
    parameters: {
      body: { anatomy },
      head: {
        ...head,
        face: { ...head.face, eyePair: pair(head.face.eyePair.left) },
        earPair: pair(head.earPair.left),
      },
      extremities: { hands: pair(hands!.left), feet: pair(feet!.left) },
    },
  };

  /** A part of the left side, and the right one that is larger by the stated share. */
  function pair<Part extends object>(left: Part): IAutoMovieHumanPair<Part> {
    return {
      left,
      right: Object.fromEntries(
        Object.entries(left).map((
          [name, value]: [string, unknown],
        ): [string, unknown] =>
          [name, typeof value === "number" ? value * (1 + apart) : value]),
      ) as Part,
    };
  }
}

/** Measures of the body that every completed person states. */
const BODY: readonly HumanMeasureName[] = [
  "inseam",
  "stature",
  "biacromialBreadth",
  "chestCircumference",
  "bustPointWidth",
  "underbustCircumference",
  "backNeckToWaist",
  "sideNeckToBustPoint",
  "waistCircumference",
  "hipCircumference",
  "neckBaseCircumference",
  "neckCircumference",
  "upperArmLength",
  "forearmLength",
  "elbowCircumference",
  "wristCircumference",
  "thighCircumference",
  "kneeCircumference",
  "calfCircumference",
  "handCircumference",
  "upperArmCircumference",
  "forearmCircumference",
];

/** Measures that are no field of the body: its mass, and those of the head, the hands and the feet. */
const ELSEWHERE: ReadonlySet<string> = new Set<HumanMeasureName>([
  "mass",
  "headLength",
  "headBreadth",
  "headCircumference",
  "faceWidth",
  "handLength",
  "handBreadth",
  "palmLength",
  "footLength",
  "footBreadth",
  "ankleHeight",
]);
