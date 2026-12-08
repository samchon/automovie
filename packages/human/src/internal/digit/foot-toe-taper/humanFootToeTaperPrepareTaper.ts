import type {
  IAutoMovieHumanDigitSpan,
  IAutoMovieHumanFootToeTaper,
} from "@automovie/interface";

import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";
import { HUMAN_DIGIT_SPAN_KNOTS } from "../digit-span/HUMAN_DIGIT_SPAN_KNOTS";

/**
 * The taper's shares at a length along the line: half width, plantar and
 * dorsal depth, each over its value at the web.
 *
 * @param index Which toe, 0 for the hallux.
 * @param length The line's length, head to apex, mm.
 * @param shaft The toe's shaft half breadth, mm.
 * @returns The shares at a length along the line from the head in millimetres.
 */
export function humanFootToeTaperPrepareTaper(
  index: number,
  length: number,
  shaft: number,
): (s: number) => IAutoMovieHumanFootToeTaper.AtResult {
  const joints: readonly number[] =
    HUMAN_FOOT_PRIOR_PRIOR.toes[index]!.joints;
  const first: IAutoMovieHumanDigitSpan.IKnot =
    HUMAN_DIGIT_SPAN_KNOTS[0]!;
  const cap: number = Math.max(0, length - shaft);

  // Stations along the line with their knots: the web halfway along the
  // proximal phalanx, then the joints, then the cap.
  const stations: [number, IAutoMovieHumanDigitSpan.IKnot][] =
    joints.length === 1
      ? [
          [0.5 * joints[0]! * length, first],
          [joints[0]! * length, HUMAN_DIGIT_SPAN_KNOTS[2]!],
          [cap, HUMAN_DIGIT_SPAN_KNOTS[3]!],
        ]
      : [
          [0.5 * joints[0]! * length, first],
          [joints[0]! * length, HUMAN_DIGIT_SPAN_KNOTS[1]!],
          [joints[1]! * length, HUMAN_DIGIT_SPAN_KNOTS[2]!],
          [cap, HUMAN_DIGIT_SPAN_KNOTS[3]!],
        ];

  // Keep the stations increasing: a station at or behind the one before
  // adds nothing.
  const kept: [number, IAutoMovieHumanDigitSpan.IKnot][] = stations.filter(
    (q: [number, IAutoMovieHumanDigitSpan.IKnot], i: number): boolean =>
      i === 0 || q[0] > stations[i - 1]![0] + MIN_GAP,
  );
  if (kept.length < 2) return (): IAutoMovieHumanFootToeTaper.AtResult => [1, 1, 1];
  function prepareShare(
    key: keyof IAutoMovieHumanDigitSpan.IKnot,
  ): (s: number) => number {
    return humanMonotoneCubicPrepareInterpolate(
      kept.map(
        (q: [number, IAutoMovieHumanDigitSpan.IKnot]): [number, number] => [
          q[0],
          q[1][key] / first[key],
        ],
      ),
    );
  }
  const width = prepareShare("width");
  const palmar = prepareShare("palmar");
  const dorsal = prepareShare("dorsal");
  const start: number = kept[0]![0];
  const end: number = kept[kept.length - 1]![0];
  return (s: number): IAutoMovieHumanFootToeTaper.AtResult => {
    const held: number = Math.min(end, Math.max(start, s));
    return [width(held), palmar(held), dorsal(held)];
  };
}

/**
 * Least spacing of two taper stations along the line, mm.
 */
const MIN_GAP: number = 0.5;
