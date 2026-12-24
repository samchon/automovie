import type { TellPopulation } from "./TellPopulation";

/** Tell a design's findings at the place where its collection holds the design. */
export function tellWithin(
  tell: TellPopulation | undefined,
  path: string,
): TellPopulation | undefined {
  return tell && ((finding): void =>
    tell(finding.shared ? finding : {
      ...finding,
      path: finding.path === "" ? path : `${path}.${finding.path}`,
    }));
}
