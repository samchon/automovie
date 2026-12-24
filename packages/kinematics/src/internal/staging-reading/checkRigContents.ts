import type { IAutoMovieRigContents } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { checkRigMass } from "./checkRigMass";

/** Test what one room of a link holds: its channels, and its rows in rising order. */
export function checkRigContents(
  { names }: IRigLayout,
  report: IReadingReport,
  segments: ReadingPath,
  { channels, rows }: IAutoMovieRigContents,
): void {
  channels.forEach(({ id }, index: number): void => {
    if (names.coordinates.get(id)?.kind === "channel") return;
    addFinding(report, {
      kind: "reference",
      segments: [...segments, "channels", index, "id"],
      value: id,
      expected: "A channel of the rig",
      reason: `The rig has no channel "${id}" that fills this room.`,
      fix: "Name a channel that the rig has.",
    });
  });
  rows.forEach(({ share, mass }, index: number): void => {
    const at: ReadingPath = [...segments, "rows", index];
    checkNumber(report, [...at, "share"], share, index === 0
      ? { least: 0, most: 1 }
      : { above: rows[index - 1]!.share, most: 1 });
    checkRigMass(report, [...at, "mass"], mass);
  });
}
