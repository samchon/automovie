import type { IReading } from "./IReading";

/** Whether an interval is the whole staging, which may be one still moment. */
export function isWholeStaging(
  { named, moments }: IReading,
  first: number,
  last: number,
): boolean {
  const [begin, end] = [named.get(first) ?? first, named.get(last) ?? last];
  return end === 1 && (begin === 0 || moments[begin]?.second === 0);
}
