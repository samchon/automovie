import type { IAutoMovieCheckExposureContinuity } from "@automovie/interface";

export function checkExposureContinuity(
  props: IAutoMovieCheckExposureContinuity.IProps,
): IAutoMovieCheckExposureContinuity.IFinding[] {
  const tolerance: number = props.tolerance ?? 1 / 3;
  if (tolerance < 0)
    throw new Error(
      "checkAutoMovieExposureContinuity: tolerance must be at or above zero.",
    );

  const seen: Set<number> = new Set<number>();
  const previous: Map<string, IAutoMovieCheckExposureContinuity.ICut> = new Map<
    string,
    IAutoMovieCheckExposureContinuity.ICut
  >();
  const findings: IAutoMovieCheckExposureContinuity.IFinding[] = [];
  for (const cut of props.cuts) {
    if (seen.has(cut.index))
      throw new Error(
        `checkAutoMovieExposureContinuity: two cuts share index ${cut.index}.`,
      );
    seen.add(cut.index);

    const before: IAutoMovieCheckExposureContinuity.ICut | undefined =
      previous.get(cut.group);
    if (
      before !== undefined &&
      cut.change !== true &&
      Math.abs(cut.ev100 - before.ev100) > tolerance
    )
      findings.push({
        group: cut.group,
        previousIndex: before.index,
        previousEv100: before.ev100,
        index: cut.index,
        ev100: cut.ev100,
      });
    previous.set(cut.group, cut);
  }
  return findings;
}
