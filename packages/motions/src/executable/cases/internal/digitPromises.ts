import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { AutoMovieHumanSide } from "@automovie/interface";

import { handDigits } from "../../../internal/hand/handDigits";
import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

/**
 * Every joint of the four fingers a hand poses stands at the bend its shape declares, within the
 * film's own angle tolerance.
 *
 * A finger that touches something is left out, because its bend follows from the touch. So is the
 * thumb: a sign shows it by where its tip lies.
 */
export function digitPromises(
  side: AutoMovieHumanSide,
  fingers: handDigits.Fingers,
  during: IMotionFeatureCase.Span,
): readonly IMotionFeaturePromise[] {
  return handDigits(side, fingers).flatMap((digit): readonly IMotionFeaturePromise[] => {
    if (digit.type === "contact" || digit.digit === "thumb") return [];
    const { flexion } = digit;
    const name = FINGERS[digit.digit];
    return SEGMENTS.map((segment, i): IMotionFeaturePromise => ({
      type: "bend", bone: `${side}${name}${segment}`, axis: "flexion", during,
      minimum: flexion[i]! - ANGLE, maximum: flexion[i]! + ANGLE,
    }));
  });
}

const FINGERS = { index: "Index", middle: "Middle", ring: "Ring", little: "Little" } as const;
const SEGMENTS = ["Proximal", "Intermediate", "Distal"] as const;
const { FILM_REFINEMENT_ANGLE: ANGLE } = AutoMovieGeometryFilmToleranceOperations;
