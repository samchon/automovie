import type { ISparseLdlPart } from "./ISparseLdlPart";
import { solveSparseLdl } from "./solveSparseLdl";

/**
 * Solve a factor of uncoupled blocks, sweeping each block only for the loads that
 * are not zero on it. A block without a load answers zero.
 *
 * @param load `channels` values for each row of the whole matrix, which stay as
 *   they are.
 * @returns The answers in the same layout.
 */
export function solveSparseLdlParts(
  parts: readonly ISparseLdlPart[],
  load: Float64Array,
  channels: number,
): Float64Array {
  const answer: Float64Array = new Float64Array(load.length);
  const active: number[] = [];
  for (const { members, factor } of parts) {
    active.length = 0;
    for (let c: number = 0; c < channels; ++c)
      for (let k: number = 0; k < members.length; ++k)
        if (load[members[k]! * channels + c] !== 0) {
          active.push(c);
          break;
        }
    const width: number = active.length;
    if (width === 0) continue;
    const packed: Float64Array = new Float64Array(members.length * width);
    for (let k: number = 0; k < members.length; ++k)
      for (let j: number = 0; j < width; ++j)
        packed[k * width + j] = load[members[k]! * channels + active[j]!]!;
    const solved: Float64Array = solveSparseLdl(factor, packed, width);
    for (let k: number = 0; k < members.length; ++k)
      for (let j: number = 0; j < width; ++j)
        answer[members[k]! * channels + active[j]!] = solved[k * width + j]!;
  }
  return answer;
}
