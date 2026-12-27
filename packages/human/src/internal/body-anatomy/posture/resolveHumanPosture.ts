import type { IAutoMovieHumanPosture } from "@automovie/interface";

import { HUMAN_POSTURE_A } from "./HUMAN_POSTURE_A";
import { HUMAN_POSTURE_ANATOMICAL } from "./HUMAN_POSTURE_ANATOMICAL";
import type { IHumanPosture } from "./IHumanPosture";

/**
 * Every angle of the posture in which a person is drawn: the author's own, else that of the named base.
 *
 * @param given The author's posture. Omitted, the A-pose.
 */
export function resolveHumanPosture(
  given: IAutoMovieHumanPosture = {},
): IHumanPosture {
  const base: IHumanPosture = BASES[given.base ?? "a"];
  return {
    shoulderAbduction: given.shoulderAbduction ?? base.shoulderAbduction,
    elbowFlexion: given.elbowFlexion ?? base.elbowFlexion,
    hipAbduction: given.hipAbduction ?? base.hipAbduction,
    fingers: {
      index: given.fingers?.index ?? base.fingers.index,
      middle: given.fingers?.middle ?? base.fingers.middle,
      ring: given.fingers?.ring ?? base.fingers.ring,
      little: given.fingers?.little ?? base.fingers.little,
    },
    thumb: {
      metacarpal: given.thumb?.metacarpal ?? base.thumb.metacarpal,
      proximal: given.thumb?.proximal ?? base.thumb.proximal,
      distal: given.thumb?.distal ?? base.thumb.distal,
    },
  };
}

const BASES: Readonly<Record<NonNullable<IAutoMovieHumanPosture["base"]>, IHumanPosture>> = {
  a: HUMAN_POSTURE_A,
  // The T-pose is the zero with level arms.
  t: { ...HUMAN_POSTURE_ANATOMICAL, shoulderAbduction: 90 },
  anatomical: HUMAN_POSTURE_ANATOMICAL,
};
