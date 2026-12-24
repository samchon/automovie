import type { IHumanAppearanceFinding } from "./IHumanAppearanceFinding";
import { settleHumanValue } from "./settleHumanValue";

/**
 * Bring the numbers of an authored group into their ranges.
 *
 * @param path Path of the group in the authored record.
 * @param group Authored group. It is not written.
 * @param ranges Least and most of each number. An omitted number stays omitted.
 * @param findings Takes one finding a changed number.
 */
export function settleHumanFields<Group extends object>(
  path: string,
  group: Group,
  ranges: { readonly [Key in keyof Group]?: readonly [least: number, most: number] },
  findings: IHumanAppearanceFinding[],
): Group {
  const drawn: Record<string, unknown> = Object.fromEntries(
    Object.entries(group),
  );
  for (
    const [key, [least, most]] of
    Object.entries(ranges) as [string, readonly [number, number]][]
  ) {
    const value: unknown = drawn[key];
    if (typeof value === "number")
      drawn[key] =
        settleHumanValue(`${path}.${key}`, value, least, most, findings);
  }
  return drawn as Group;
}
