import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";

/** Test the runs of a sheet whose matter differs: their triangles and their own numbers. */
export function checkPanels(
  report: IReadingReport,
  segments: ReadingPath,
  { id, triangles, panels = [] }: IAutoMovieRigLooseSheet,
): void {
  const count: number = Math.floor(triangles.length / 3);
  panels.forEach((panel, index: number): void => {
    const place: ReadingPath = [...segments, "panels", index];
    checkNumber(report, [...place, "retardation"], panel.retardation, { least: 0, unit: "s" });
    checkNumber(report, [...place, "thickness"], panel.thickness, { above: 0, unit: "m" });
    checkNumber(report, [...place, "density"], panel.density, { above: 0 });
    checkNumber(report, [...place, "stretch"], panel.stretch ?? undefined, { above: 0 });
    checkNumber(report, [...place, "across"], panel.across ?? undefined, { above: 0 });
    checkNumber(report, [...place, "shear"], panel.shear ?? undefined, { least: 0 });
    checkNumber(report, [...place, "bend"], panel.bend, { least: 0 });
    if (
      checkNumber(report, [...place, "from"], panel.from, { least: 0, most: count - 1, whole: true }) === false
    )
      return;
    if (
      checkNumber(report, [...place, "count"], panel.count, { least: 1, most: count - panel.from, whole: true }) === false
    )
      return;
    const other: number = panels.slice(0, index).findIndex((before): boolean => before.from < panel.from + panel.count && panel.from < before.from + before.count);
    if (other >= 0)
      addFinding(report, {
        kind: "duplicate",
        segments: [...place, "from"],
        value: panel.from,
        expected: "Each triangle in one panel",
        reason: `Panels ${other} and ${index} of "${id}" share triangles.`,
        fix: "Let each run end before the next one begins.",
      });
  });
}
