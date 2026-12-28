import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieRigLooseSheet } from "@automovie/interface";

/** Test the runs of a sheet whose matter differs: their triangles and their own numbers. */
export function checkPanels(
  report: Reading.IReadingReport,
  segments: Reading.ReadingPath,
  { id, triangles, panels = [] }: IAutoMovieRigLooseSheet,
): void {
  if (panels.length === 0) return;
  const count: number = Math.floor(triangles.length / 3);
  const owner: Int32Array = new Int32Array(count).fill(-1);
  const invalid: { readonly index: number; readonly from: number; readonly end: number }[] = [];
  for (let index: number = 0; index < panels.length; ++index) {
    const panel = panels[index]!;
    const place: Reading.ReadingPath = [...segments, "panels", index];
    Reading.checkNumber(report, [...place, "friction"], panel.friction, { least: 0 });
    Reading.checkNumber(report, [...place, "retardation"], panel.retardation, { least: 0, unit: "s" });
    Reading.checkNumber(report, [...place, "thickness"], panel.thickness, { above: 0, unit: "m" });
    Reading.checkNumber(report, [...place, "density"], panel.density, { above: 0 });
    Reading.checkNumber(report, [...place, "stretch"], panel.stretch ?? undefined, { above: 0 });
    Reading.checkNumber(report, [...place, "across"], panel.across ?? undefined, { above: 0 });
    Reading.checkNumber(report, [...place, "shear"], panel.shear ?? undefined, { least: 0 });
    Reading.checkNumber(report, [...place, "bend"], panel.bend, { least: 0 });
    const from: number = panel.from;
    const size: number = panel.count;
    if (
      Reading.checkNumber(report, [...place, "from"], from, { least: 0, most: count - 1, whole: true }) === false
    ) {
      invalid.push({ index, from, end: from + size });
      continue;
    }
    if (
      Reading.checkNumber(report, [...place, "count"], size, { least: 1, most: count - from, whole: true }) === false
    ) {
      invalid.push({ index, from, end: from + size });
      continue;
    }
    const end: number = from + size;
    let other: number = -1;
    for (let t: number = from; t < end; ++t) {
      const prev: number = owner[t]!;
      if (prev < 0) owner[t] = index;
      else if (other < 0 || prev < other) other = prev;
    }
    for (let i: number = 0; i < invalid.length; ++i) {
      const before = invalid[i]!;
      if (before.from < end && from < before.end && (other < 0 || before.index < other))
        other = before.index;
    }
    if (other >= 0)
      Reading.addFinding(report, {
        kind: "duplicate",
        segments: [...place, "from"],
        value: from,
        expected: "Each triangle in one panel",
        reason: `Panels ${other} and ${index} of "${id}" share triangles.`,
        fix: "Let each run end before the next one begins.",
      });
  }
}
