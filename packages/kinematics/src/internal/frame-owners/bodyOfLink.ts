/**
 * Number of the body to which a link belongs, among the links of all bodies, or -1 before the first.
 *
 * @param first Number of the first link of each body, rising.
 */
export function bodyOfLink(first: Int32Array, link: number): number {
  let low: number = 0;
  let high: number = first.length;
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (first[middle]! <= link) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
