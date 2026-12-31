import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieRigForm } from "@automovie/interface";

/** Test one changing solid form of a link: its channel, rising rows, and non-negative travel bounds. */
export function checkRigForms(
  { names }: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  forms: readonly IAutoMovieRigForm[],
): void {
  forms.forEach((form, index: number): void => {
    const at: AutoMovieGeometryRigReadingOperations.ReadingPath = [...segments, index];
    if (names.coordinates.get(form.channel)?.kind !== "channel") {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "reference",
        segments: [...at, "channel"],
        value: form.channel,
        expected: "A channel of the rig",
        reason: `The rig has no channel "${form.channel}" driving this form.`,
        fix: "Name a channel that the rig has.",
      });
    }
    if (form.rows.length < 2) {
      AutoMovieGeometryRigReadingOperations.addFinding(report, {
        kind: "range",
        segments: [...at, "rows"],
        value: form.rows.length,
        expected: "At least two rows",
        reason: `A changing form requires at least two rows; received ${form.rows.length}.`,
        fix: "Supply at least two strictly rising rows.",
      });
      return;
    }
    form.rows.forEach((row, rowIndex: number): void => {
      const rowAt: AutoMovieGeometryRigReadingOperations.ReadingPath = [...at, "rows", rowIndex];
      if (rowIndex > 0) {
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...rowAt, "at"], row.at, {
          above: form.rows[rowIndex - 1]!.at,
        });
      } else {
        AutoMovieGeometryRigReadingOperations.checkNumber(report, [...rowAt, "at"], row.at, {});
      }
      AutoMovieGeometryRigReadingOperations.checkNumber(report, [...rowAt, "travel"], row.travel, {
        least: 0,
        unit: "m",
      });
    });
  });
}
