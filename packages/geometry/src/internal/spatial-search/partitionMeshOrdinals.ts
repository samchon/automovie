import { expBinary64 } from "../binary64/binary64Operations/expBinary64";
import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { swapMeshOrdinals } from "./swapMeshOrdinals";

/*
 * Partition the inclusive ordinal range at its nth element in place.
 *
 * Floyd–Rivest selection adapted from mourner/quickselect, index.js,
 * c26429fd0a6f7b63b48a269e04748c34e8c0c5f4.
 *
 * ISC License
 * Copyright (c) 2024, Vladimir Agafonkin
 * Permission to use, copy, modify, and/or distribute this software for any purpose
 * with or without fee is hereby granted, provided that the above copyright notice
 * and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
 * REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
 * FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
 * INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
 * OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
 * TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
 * THIS SOFTWARE.
 */
/**
 * @reference [quickselect](https://github.com/mourner/quickselect): the selection of
 * the nth entry
 */
export function partitionMeshOrdinals(
  order: Int32Array,
  nth: number,
  left: number,
  right: number,
  compare: (a: number, b: number) => number,
): void {
  while (left < right) {
    if (right - left > 600) {
      const count: number = right - left + 1;
      const rank: number = nth - left + 1;
      const logCount: number = logBinary64(count);
      const sample: number = 0.5 * expBinary64((2 * logCount) / 3);
      const deviation: number =
        0.5 *
        Math.sqrt((logCount * sample * (count - sample)) / count) *
        (rank < count / 2 ? -1 : 1);
      const low: number = Math.max(
        left,
        Math.floor(nth - (rank * sample) / count + deviation),
      );
      const high: number = Math.min(
        right,
        Math.floor(nth + ((count - rank) * sample) / count + deviation),
      );
      partitionMeshOrdinals(order, nth, low, high, compare);
    }

    const pivot: number = order[nth]!;
    let i: number = left;
    let j: number = right;
    swapMeshOrdinals(order, left, nth);
    if (compare(order[right]!, pivot) > 0) swapMeshOrdinals(order, left, right);
    while (i < j) {
      swapMeshOrdinals(order, i, j);
      ++i;
      --j;
      while (compare(order[i]!, pivot) < 0) ++i;
      while (compare(order[j]!, pivot) > 0) --j;
    }
    if (compare(order[left]!, pivot) === 0) swapMeshOrdinals(order, left, j);
    else swapMeshOrdinals(order, ++j, right);
    if (j <= nth) left = j + 1;
    if (nth <= j) right = j - 1;
  }
}
