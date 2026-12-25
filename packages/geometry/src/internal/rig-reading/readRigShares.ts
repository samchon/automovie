import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IReadingRemedy } from "./IReadingRemedy";
import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { UNIT_TOLERANCE } from "./UNIT_TOLERANCE";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { findRigCoordinate } from "./findRigCoordinate";

/** Find the coordinates of all shares and test how they are divided. */
export function readRigShares(
  layout: IRigLayout,
  report: IReadingReport,
): readonly IAutoMovieResolvedRig.IShare[] {
  const { rig, names, coordinates } = layout;
  return (rig.shares ?? []).map((
    { id, parts },
    index: number,
  ): IAutoMovieResolvedRig.IShare => {
    const segments: ReadingPath = ["shares", index, "parts"];
    const seen: number[] = [];
    if (parts.length < 2)
      refuse("range", segments, parts.length, "Two parts at least", `"${id}" has ${parts.length} parts.`, "Name the joint itself, or add the other parts.");
    parts.forEach(({ coordinate }, part: number): void => {
      const place: ReadingPath = [...segments, part, "coordinate"];
      if (names.coordinates.get(coordinate.of)?.kind === "channel") {
        refuse("reference", place, coordinate.of, "A coordinate of a joint", `"${coordinate.of}" is a channel and moves no link.`, "Name a joint.");
        return;
      }
      const found: number | null = findRigCoordinate(layout, report, place, coordinate);
      if (found === null) return;
      if (seen.includes(found))
        refuse("duplicate", place, coordinate.of, "Each coordinate once", `"${coordinate.of}" is a part already.`, "Remove one of both parts.");
      else if (
        seen.length > 0 && coordinates[seen[0]!]!.unit !== coordinates[found]!.unit
      )
        refuse("unsupported", place, coordinate.of, `A coordinate in ${coordinates[seen[0]!]!.unit}, as the first part`, "A turn and a length have no sum.", "Divide them apart.");
      seen.push(found);
    });
    const stated: readonly number[] = parts.flatMap((
      { share },
    ): readonly number[] => (share === undefined ? [] : [share]));
    if (stated.length > 0) {
      const silent: number = parts.findIndex(({ share }): boolean => share === undefined);
      const inside: boolean = parts.map(({ share }, part: number): boolean => checkNumber(report, [...segments, part, "share"], share, { least: 0, most: 1 })).every(Boolean);
      const sum: number = stated.reduce((
        total: number,
        share: number,
      ): number => total + share, 0);
      const bare: IReadingRemedy = { at: segments, to: parts.map((
        { coordinate },
      ) => ({ coordinate })), note: "The parts are divided as if none stated its share." };
      if (silent >= 0)
        refuse("missing", [...segments, silent, "share"], null, "A share for every part, or for none", "Other parts state their share.", "State this share as well.", bare);
      else if (inside && Math.abs(sum - 1) > UNIT_TOLERANCE)
        refuse("range", segments, sum, `Shares that sum to 1 within ${UNIT_TOLERANCE}`, `The shares sum to ${sum}.`, "Divide each share by the sum.",
          sum > 0 ? { at: segments, to: parts.map((part) => ({ ...part, share: part.share! / sum })), note: "Each share is read as divided by the sum." } : bare);
    }
    return { coordinates: Int32Array.from(seen), shares: stated.length > 0 ? Float64Array.from(stated) : null };
  });

  function refuse(
    kind: "range" | "reference" | "duplicate" | "unsupported" | "missing",
    segments: ReadingPath,
    value: number | string | null,
    expected: string,
    reason: string,
    fix: string,
    remedy?: IReadingRemedy,
  ): void {
    addFinding(report, {
      kind,
      segments,
      value,
      expected,
      reason,
      fix,
      ...(remedy === undefined ? {} : { remedy }),
    });
  }
}
