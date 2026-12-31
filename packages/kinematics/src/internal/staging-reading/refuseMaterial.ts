import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";

/**
 * Report a material that the rig does not declare. It is read as one that states no number, so
 * that what is made of it stays.
 */
export function refuseMaterial(
  { rig, names }: AutoMovieGeometryRigReadingOperations.IRigLayout,
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  name: string,
): void {
  const added: Map<string, number> = new Map<string, number>();
  for (const { at, to } of report.remedies.values())
    if (
      at[0] === "materials" &&
      at.length === 2 &&
      typeof to === "object" &&
      to !== null &&
      "id" in to
    ) {
      const id: string = `${to.id}`;
      if (added.has(id) === false) added.set(id, added.size);
    }
  const known: number | undefined = added.get(name);
  AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
        (rig.materials?.length ?? 0) + (known === undefined ? added.size : known),
      ],
      to: { id: name },
      note: `"${name}" is read as a material that states no number.`,
    },
  });
}
