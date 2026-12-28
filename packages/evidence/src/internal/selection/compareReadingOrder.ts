/**
 * Order two relative paths as a reader meets them: folder by folder, by the
 * leading number at any width, then by code units. A numbered name comes
 * before an unnumbered one.
 */
export function compareReadingOrder(left: string, right: string): number {
  const a: string[] = left.split("/");
  const b: string[] = right.split("/");
  for (let index: number = 0; index < Math.min(a.length, b.length); index++) {
    const order: number =
      compare(leadingNumber(a[index]!), leadingNumber(b[index]!)) ||
      compare(a[index]!, b[index]!);
    if (order !== 0) return order;
  }
  return a.length - b.length;
}

/** The order number a name starts with, as in `010-open.md`. */
function leadingNumber(name: string): number {
  const digits: string | undefined = LEADING_NUMBER.exec(name)?.[1];
  return digits === undefined ? Number.POSITIVE_INFINITY : Number(digits);
}

const LEADING_NUMBER: RegExp = /^(\d+)-/u;

/** Compare two numbers or two texts, texts by code units. */
function compare<T extends number | string>(left: T, right: T): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
