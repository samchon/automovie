import type {
  IAutoMovieHumanDigitSpan,
  IAutoMovieHumanFootToeTaper,
} from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { HUMAN_DIGIT_SPAN_KNOTS } from "../digit-span/HUMAN_DIGIT_SPAN_KNOTS";
import { prepareHumanMeasuredSpan } from "../digit-span/prepareHumanMeasuredSpan";
import { validateHumanDigitSpanKnots } from "../digit-span/validateHumanDigitSpanKnots";

/**
 * The taper's shares at a length along the line: half width, plantar and
 * dorsal depth, each over its value at the web.
 *
 * @param index Which toe, 0 for the hallux.
 * @param length The line's length, head to apex, mm.
 * @param shaft The toe's shaft half breadth, mm.
 * @param knots Measured sections in web units.
 * @returns The shares at a length along the line from the head in millimetres.
 */
export function humanFootToeTaperPrepareTaper(
  index: number,
  length: number,
  shaft: number,
  knots: IAutoMovieHumanDigitSpan.Knots = HUMAN_DIGIT_SPAN_KNOTS,
): (s: number) => IAutoMovieHumanFootToeTaper.AtResult {
  if (
    !Number.isInteger(index) || index < 0 || index >= HUMAN_FOOT_PRIOR_PRIOR.toes.length ||
    !Number.isFinite(length) || length <= 0 || !Number.isFinite(shaft) || shaft <= 0
  )
    throw new Error("Toe taper requires an existing ray and positive finite dimensions");
  if (knots !== HUMAN_DIGIT_SPAN_KNOTS) validateHumanDigitSpanKnots(knots);
  const joints: readonly number[] = HUMAN_FOOT_PRIOR_PRIOR.toes[index]!.joints;
  const first: IAutoMovieHumanDigitSpan.IKnot = knots[0];
  // No exposed shaft remains if a terminal radius consumes the whole ray.
  if (shaft >= length)
    return (): IAutoMovieHumanFootToeTaper.AtResult => [1, 1, 1];
  const cap: number = length - shaft;

  // Stations along the line with their knots: the web halfway along the
  // proximal phalanx, then the joints, then the cap.
  const stations: [number, IAutoMovieHumanDigitSpan.IKnot][] =
    joints.length === 1
      ? [
          [0.5 * joints[0]! * length, first],
          [joints[0]! * length, knots[2]],
          [cap, knots[3]],
        ]
      : [
          [0.5 * joints[0]! * length, first],
          [joints[0]! * length, knots[1]],
          [joints[1]! * length, knots[2]],
          [cap, knots[3]],
        ];

  // Keep the stations increasing: a station at or behind the one before
  // adds nothing.
  const kept: [number, IAutoMovieHumanDigitSpan.IKnot][] = stations.filter(
    (q: [number, IAutoMovieHumanDigitSpan.IKnot], i: number): boolean =>
      i === 0 || q[0] > stations[i - 1]![0],
  );
  if (kept.length < 2)
    return (): IAutoMovieHumanFootToeTaper.AtResult => [1, 1, 1];
  return prepareHumanMeasuredSpan(kept, [1, 1, 1]);
}
