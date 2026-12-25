import { pair } from "../../../internal/expression/pair";
import type { playRows } from "./playRows";

/**
 * Rows of a swallow: the lips press, the throat tightens and the head dips by 3 degrees at full
 * size. The weights are chosen.
 *
 * @param step Seconds from each of the five rows to the next.
 * @param size Share of it that shows.
 */
export function gulpRows(step: number, size: number): readonly [playRows.IRow, ...playRows.IRow[]] {
  const press = (lips: number, neck: number): playRows.IShown => pair({ mouthPress: size * lips, neckTension: size * neck });
  return [
    [0, { ...press(0, 0), "head.flexion": 0 }], [step, press(0.5, 0)], [step, { ...press(0.3, 0.55), "head.flexion": 3 * size }],
    [step, press(0.15, 0.275)], [step, { ...press(0, 0), "head.flexion": 0 }],
  ];
}
