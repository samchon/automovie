import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigCouplingTie,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { checkRange } from "./checkRange";
import { findRigCoordinate } from "./findRigCoordinate";

/**
 * Read when a tie between coordinates binds, and which way.
 *
 * A condition that no value of its coordinate meets leaves the tie off for ever, which is
 * told and not refused.
 */
export function readRigTie(
  layout: IRigLayout,
  report: IReadingReport,
  segments: ReadingPath,
  { while: conditions, at, oneWay }: IAutoMovieRigCouplingTie,
): IAutoMovieResolvedRig.ITie {
  checkNumber(report, [...segments, "oneWay", "pitch"], oneWay?.pitch, {
    above: 0,
  });
  if (conditions?.length === 0)
    addFinding(report, {
      kind: "missing",
      segments: [...segments, "while"],
      expected: "One condition at least",
      reason: "The list is empty, so the tie always binds.",
      fix: "State what has to be met, or leave the list out.",
      remedy: {
        at: [...segments, "while"],
        note: "The tie is read as one that always binds.",
      },
    });
  const read: readonly IAutoMovieResolvedRig.ICondition[] | undefined =
    conditions?.flatMap(({ coordinate, range }, index: number) => {
      const place: ReadingPath = [...segments, "while", index];
      const sound: boolean = checkRange(report, [...place, "range"], range);
      const found: number | null = findRigCoordinate(
        layout,
        report,
        [...place, "coordinate"],
        coordinate,
      );
      if (found === null) return [];
      const { least, most }: IAutoMovieResolvedCoordinate =
        layout.coordinates[found]!;
      if (sound && (range.least > most || range.most < least))
        addFinding(report, {
          kind: "range",
          segments: [...place, "range"],
          value: [range.least, range.most],
          expected: `A range that meets that of "${coordinate.of}" from ${least} to ${most}`,
          reason: "The condition is never met, so the tie never binds.",
          fix: "State a range that the coordinate reaches.",
          warning: true,
        });
      return [{ coordinate: found, least: range.least, most: range.most }];
    });
  return {
    ...(read === undefined ? {} : { while: read }),
    ...(at === undefined ? {} : { engaged: true }),
    ...(oneWay === undefined
      ? {}
      : {
          oneWay: {
            sign: oneWay.toward === "greater" ? 1 : -1,
            pitch: oneWay.pitch ?? 0,
          },
        }),
  };
}
