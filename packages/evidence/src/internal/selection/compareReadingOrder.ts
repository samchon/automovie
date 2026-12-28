import { leadingNumber } from "./leadingNumber";

/**
 * Order two relative paths as a reader meets them: folder by folder, by the
 * leading number at any width, then by code units. A numbered name comes
 * before an unnumbered one.
 */
export function compareReadingOrder(left: string, right: string): number {
  const a: string[] = left.split("/");
  const b: string[] = right.split("/");
  for (let index: number = 0; index < Math.min(a.length, b.length); index++) {
    const first: bigint | undefined = leadingNumber(a[index]!);
    const second: bigint | undefined = leadingNumber(b[index]!);
    if (first !== second) {
      if (first === undefined) return 1;
      if (second === undefined) return -1;
      return first < second ? -1 : 1;
    }
    const order: number = compare(a[index]!, b[index]!);
    if (order !== 0) return order;
  }
  return a.length - b.length;
}

/** Compare names with equal or absent numbers by code units. */
function compare(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
