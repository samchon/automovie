import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanPair,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { HUMAN_HAND_PROPORTIONS } from "../../hand/hand-proportions/HUMAN_HAND_PROPORTIONS";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import type { HumanMeasureName } from "../../measure-estimate/HumanMeasureName";
import { estimateHumanMeasures } from "../../measure-estimate/estimateHumanMeasures";
import { HUMAN_AVERAGE_PARAMETERS } from "../../parameter-resolution/HUMAN_AVERAGE_PARAMETERS";
import type { IHumanTestPerson } from "./IHumanTestPerson";
import type { IHumanTestRecord } from "./IHumanTestRecord";
import { normalQuantile } from "./normalQuantile";

/**
 * Complete a person of the tests from a few measures. It states the same measures as the
 * average person of its sex, each at its most likely value.
 */
export function createHumanTestPerson({ sex, measures, percentiles, apart = 0 }: IHumanTestRecord): IHumanTestPerson {
  const known: Partial<Record<HumanMeasureName, number>> = { ...measures };
  for (const [name, share] of Object.entries(percentiles ?? {}) as [HumanMeasureName, number][]) {
    const { value, deviation } = estimateHumanMeasures(known, sex)[name];
    known[name] = value + normalQuantile(share) * deviation;
  }
  const estimate: ReturnType<typeof estimateHumanMeasures> = estimateHumanMeasures(known, sex);
  function likely(name: HumanMeasureName): number {
    return estimate[name].value;
  }

  const anatomy: IAutoMovieHumanBodyAnatomy = { sex };
  for (const name of Object.keys(HUMAN_AVERAGE_PARAMETERS[sex].body.anatomy))
    if (Object.hasOwn(estimate, name))
      anatomy[name as HumanMeasureName & keyof IAutoMovieHumanBodyAnatomy] = likely(name as HumanMeasureName);

  // The measures of the head that the body tells. The resolver completes the face from them.
  const vault: Partial<IAutoMovieHumanHeadIdentity> = {
    length: likely("headLength"),
    cephalicIndex: (100 * likely("headBreadth")) / likely("headLength"),
    circumference: likely("headCircumference"),
    faceWidth: likely("faceWidth"),
  };
  const head: IAutoMovieHumanHeadIdentity = humanHeadAnatomyResolve({
    body: { anatomy },
    head: vault,
  } as IAutoMovieHumanParameters);
  return {
    mass: likely("mass"),
    params: {
      body: { anatomy },
      head: {
        ...head,
        face: { ...head.face, eyePair: pair(head.face.eyePair.left) },
        earPair: pair(head.earPair.left),
      },
      extremities: {
        hands: pair({
          handLength: likely("handLength"),
          palmLength: likely("palmLength"),
          handBreadth: likely("handBreadth"),
          thumbLength: HUMAN_HAND_PROPORTIONS.thumb[sex === "female" ? 0 : 1] * likely("handLength"),
        }),
        feet: pair({
          footLength: likely("footLength"),
          footBreadth: likely("footBreadth"),
          ankleHeight: likely("ankleHeight"),
        }),
      },
    },
  };

  /** A part of the left side, and the right one that is larger by the stated share. */
  function pair<Part extends object>(left: Part): IAutoMovieHumanPair<Part> {
    return {
      left,
      right: Object.fromEntries(
        Object.entries(left).map(([name, value]: [string, unknown]): [string, unknown] =>
          [name, typeof value === "number" ? value * (1 + apart) : value]),
      ) as Part,
    };
  }
}
