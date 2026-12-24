import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/**
 * Report a material that the rig does not declare. It is read as one that states no number, so
 * that what is made of it stays.
 */
export function refuseMaterial(
  { rig, names }: IRigLayout,
  report: IReadingReport,
  segments: ReadingPath,
  name: string,
): void {
  const added: string[] = [];
  for (const { at, to } of report.remedies.values())
    if (
      at[0] === "materials" &&
      at.length === 2 &&
      typeof to === "object" &&
      to !== null &&
      "id" in to &&
      added.includes(`${to.id}`) === false
    )
      added.push(`${to.id}`);
  const known: number = added.indexOf(name);
  addFinding(report, {
    kind: "reference",
    segments,
    value: name,
    expected: "The id of a material",
    reason: `"${name}" names no such part: a material is needed here.`,
    fix: "Name one of the existing materials, or declare this one.",
    feasible: {
      kind: "alternatives",
      values: Array.from(names.materials.keys()),
    },
    remedy: {
      at: [
        "materials",
        (rig.materials?.length ?? 0) + (known < 0 ? added.length : known),
      ],
      to: { id: name },
      note: `"${name}" is read as a material that states no number.`,
    },
  });
}
