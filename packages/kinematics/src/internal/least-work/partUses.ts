import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IBaseUse } from "./IBaseUse";

/**
 * Give each second to one base where two state the same coordinate and none takes over by a ramp.
 *
 * The one whose statement stands first keeps its time. The other one counts before and
 * behind it, which is told.
 *
 * @param name Name of what they state.
 * @param uses In order of their begin.
 */
export function partUses(
  name: string,
  uses: readonly IBaseUse[],
  findings: StagedFinding[],
): readonly IBaseUse[] {
  let parted: readonly IBaseUse[] = uses;
  for (;;) {
    const index: number = parted.findIndex((
      use: IBaseUse,
      at: number,
    ): boolean => {
      const next: IBaseUse | undefined = parted[at + 1];
      return next !== undefined && next.ramp === 0 && next.interval.start < use.interval.end;
    });
    if (index < 0) return parted;
    const [first, second]: readonly [IBaseUse, IBaseUse] = [
      parted[index]!,
      parted[index + 1]!,
    ];
    const [keeps, gives]: readonly [IBaseUse, IBaseUse] = first.order < second.order
      ? [first, second]
      : [second, first];
    findings.push(stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
      kind: "conflict",
      value: `${second.interval.start} s`,
      expected: "One base at a time for each coordinate, or a ramp over which the later one takes over",
      reason: `${first.name} and ${second.name} both state ${name} from ${second.interval.start} to ${Math.min(first.interval.end, second.interval.end)} s. There ${keeps.name} counts, which is stated first.`,
      fix: `End ${first.name} where ${second.name} begins, or give ${second.name} a ramp.`,
    }));
    const { start, end } = gives.interval;
    const left: readonly IBaseUse[] = [
      { ...gives, interval: { start, end: Math.min(end, keeps.interval.start) } },
      { ...gives, interval: { start: Math.max(start, keeps.interval.end), end }, yields: true },
    ].filter(({ interval }: IBaseUse): boolean => interval.end > interval.start);
    parted = [...parted.filter((use: IBaseUse): boolean => use !== gives), ...left]
      .sort((a: IBaseUse, b: IBaseUse): number => a.interval.start - b.interval.start || a.order - b.order);
  }
}
