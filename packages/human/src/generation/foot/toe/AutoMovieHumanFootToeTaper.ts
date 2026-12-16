import type {
  IAutoMovieHumanDigitSpan,
  IAutoMovieHumanFootToeTaper,
} from "@automovie/interface";

import { humanFootToeTaperPrepareTaper } from "../../../internal/digit/foot-toe-taper/humanFootToeTaperPrepareTaper";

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
 * plantar one) when the prior applies. Observed profiles supply each ray's
 * own taper and may include local increases in depth.
 */
export namespace AutoMovieHumanFootToeTaper {
  /**
   * The taper's shares at a length along the line: half width, plantar and
   * dorsal depth, each over its value at the web.
   *
   * @param index Which toe, 0 for the hallux.
   * @param length The line's length, head to apex, mm.
   * @param shaft The toe's shaft half breadth, mm.
   * @param knots Optional measured sections in web units.
   * @returns The shares at a length along the line from the head in millimetres.
   */
  export function prepareTaper(
    index: number,
    length: number,
    shaft: number,
    knots?: IAutoMovieHumanDigitSpan.Knots,
  ): (s: number) => IAutoMovieHumanFootToeTaper.AtResult {
    return humanFootToeTaperPrepareTaper(index, length, shaft, knots);
  }
}
