import type { IAutoMovieHumanDigitProfile } from "@automovie/interface";

import { HUMAN_DIGIT_STATIONS_JOINT_STEP } from "./HUMAN_DIGIT_STATIONS_JOINT_STEP";
import { HUMAN_DIGIT_STATIONS_JOINT_WINDOW } from "./HUMAN_DIGIT_STATIONS_JOINT_WINDOW";
import { HUMAN_DIGIT_STATIONS_RESOLVE } from "./HUMAN_DIGIT_STATIONS_RESOLVE";
import { HUMAN_DIGIT_STATIONS_STEP } from "./HUMAN_DIGIT_STATIONS_STEP";

/**
 * The stations of one digit, increasing, from its first section to its cap.
 *
 * @param first Arc length of the first own section along the digit's line, mm.
 * @param cap Arc length where the rounded tip starts, mm.
 * @param joints Arc lengths of the digit's interphalangeal joints along the line, mm.
 * @param windows The profile's narrow reliefs along the line (`AutoMovieHumanDigitProfile.windows`), each of a positive half width.
 * @throws {RangeError} For a window whose half width is not positive, or a station step the line's arc lengths cannot represent.
 */
export function humanDigitStationsOf(
  first: number,
  cap: number,
  joints: readonly number[],
  windows: readonly IAutoMovieHumanDigitProfile.IWindow[],
): number[] {
  for (const w of windows)
    if (w.half <= 0)
      throw new RangeError(
        `A digit's relief window at ${w.at} mm needs a positive half width, not ${w.half} mm`,
      );
  const out: number[] = [first];
  const last: number = cap - 2.5;

  // Walk from the first section, closing the step inside a joint's window
  // and inside every relief window to a share of its half width. Every
  // step is positive, so the walk reaches the cap after at most
  // (last - first) over the least step; a step under half an ulp of the
  // arc length would leave it standing, and is refused.
  let s: number = first;
  while (s < last) {
    const near: boolean = joints.some(
      (j: number): boolean => Math.abs(s - j) <= HUMAN_DIGIT_STATIONS_JOINT_WINDOW,
    );
    const fine: number = windows.reduce(
      (step: number, w: IAutoMovieHumanDigitProfile.IWindow): number =>
        Math.abs(s - w.at) <= w.half + step
          ? Math.min(step, w.half / HUMAN_DIGIT_STATIONS_RESOLVE)
          : step,
      near ? HUMAN_DIGIT_STATIONS_JOINT_STEP : HUMAN_DIGIT_STATIONS_STEP,
    );
    if (s + fine <= s)
      throw new RangeError(
        `A digit's station step of ${fine} mm does not advance its arc length past ${s} mm`,
      );
    s += fine;
    if (s < last) out.push(s);
  }
  for (const back of TIP_RINGS) out.push(cap - back);

  // A ring closer than a tenth of a millimetre to its neighbour adds nothing.
  return out.filter(
    (x: number, i: number): boolean => i === 0 || x > out[i - 1]! + 0.1,
  );
}

/**
 * Where the first tip rings stand before the cap, mm: the cap's last 1.2, 0.3 and 0.
 */
const TIP_RINGS: readonly number[] = [1.2, 0.3, 0];
