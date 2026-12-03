import type {
  IAutoMovieHumanDigitSpan,
  IAutoMovieHumanFootToeTaper,
} from "@automovie/interface";

import { AutoMovieHumanMonotoneCubic } from "../lofting/AutoMovieHumanMonotoneCubic";
import { AutoMovieHumanDigitSpan } from "./AutoMovieHumanDigitSpan";
import { AutoMovieHumanFootPrior } from "./AutoMovieHumanFootPrior";

/**
 * A toe's taper along its line: the digit span law
 * ({@link AutoMovieHumanDigitSpan}, the observed shares of a digit's half
 * width, palmar and dorsal depths at its web, middle joint, distal joint and
 * cap) laid on the toe's own joints, as shares of the toe's section at its
 * web.
 *
 * A toe is a digit on the finger's plan: its proximal phalanx starts at the
 * metatarsal head (the line's start), its web stands halfway along that
 * phalanx (Gray 1918, the web reaching the middle of the proximal phalanx),
 * its joints at the prior's shares of the line, and its cap about one shaft
 * half breadth short of the apex, where the round tip starts. The hallux has
 * one interphalangeal joint, which takes the distal joint's knot. Behind the
 * web the shares hold the web's, so the root's flare and the web surface
 * keep the toe's root. The shares give the shaft its taper toward the tip
 * and the nail side its flattening (the dorsal share falls faster than the
 * plantar one), the same law on every person.
 */
export namespace AutoMovieHumanFootToeTaper {
  /**
   * The taper's shares at a length along the line: half width, plantar and
   * dorsal depth, each over its value at the web.
   *
   * @param index Which toe, 0 for the hallux.
   * @param length The line's length, head to apex, mm.
   * @param shaft The toe's shaft half breadth, mm.
   * @returns The shares at a length along the line from the head in millimetres.
   */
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
}

/*
 * Least spacing of two taper stations along the line, mm.
 */
const MIN_GAP: number = 0.5;
