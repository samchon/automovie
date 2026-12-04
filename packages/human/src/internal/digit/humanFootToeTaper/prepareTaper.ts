import type { IAutoMovieHumanDigitSpan, IAutoMovieHumanFootToeTaper } from "@automovie/interface";
import { AutoMovieHumanMonotoneCubic } from "../../../lofting/AutoMovieHumanMonotoneCubic";
import { AutoMovieHumanDigitSpan } from "../../../generation/AutoMovieHumanDigitSpan";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function prepareTaper(
  index: number,
  length: number,
  shaft: number,
): (s: number) => IAutoMovieHumanFootToeTaper.AtResult {
  const joints: readonly number[] =
    AutoMovieHumanFootPrior.PRIOR.toes[index]!.joints;
  const first: IAutoMovieHumanDigitSpan.IKnot =
    AutoMovieHumanDigitSpan.KNOTS[0]!;
  const cap: number = Math.max(0, length - shaft);

  // Stations along the line with their knots: the web halfway along the
  // proximal phalanx, then the joints, then the cap.
  const stations: [number, IAutoMovieHumanDigitSpan.IKnot][] =
    joints.length === 1
      ? [
          [0.5 * joints[0]! * length, first],
          [joints[0]! * length, AutoMovieHumanDigitSpan.KNOTS[2]!],
          [cap, AutoMovieHumanDigitSpan.KNOTS[3]!],
        ]
      : [
          [0.5 * joints[0]! * length, first],
          [joints[0]! * length, AutoMovieHumanDigitSpan.KNOTS[1]!],
          [joints[1]! * length, AutoMovieHumanDigitSpan.KNOTS[2]!],
          [cap, AutoMovieHumanDigitSpan.KNOTS[3]!],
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
    return AutoMovieHumanMonotoneCubic.prepareInterpolate(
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

/*
 * Least spacing of two taper stations along the line, mm.
 */
const MIN_GAP: number = 0.5;
