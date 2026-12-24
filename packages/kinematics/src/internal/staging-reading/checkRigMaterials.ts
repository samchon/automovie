import type { IAutoMovieRigMaterial } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";

/** Test the responses of all materials, and that two which name each other agree. */
export function checkRigMaterials(
  { rig, names }: IRigLayout,
  report: IReadingReport,
): void {
  rig.materials?.forEach((material, index: number): void => {
    const segments: ReadingPath = ["materials", index];
    const { compliance, maximumCompression } = material;
    checkResponse(material, segments);
    for (const field of ["compliance", "damping", "rolling"] as const)
      checkNumber(report, [...segments, field], material[field], { least: 0 });
    checkNumber(report, [...segments, "scraping"], material.scraping, { most: 0 });
    checkNumber(report, [...segments, "maximumCompression"], maximumCompression, { above: 0, unit: "m" });
    if (
      compliance !== undefined && compliance > 0 && maximumCompression === undefined
    )
      addFinding(report, {
        kind: "missing",
        segments: [...segments, "maximumCompression"],
        expected: "The greatest depth of a material that gives way",
        reason: `"${material.id}" gives way by ${compliance} m for each newton without an end.`,
        fix: "State maximumCompression, or a compliance of 0.",
        remedy: { at: [...segments, "compliance"], to: 0, note: "The material is read as one that does not give way." },
      });
    checkPressed(material, segments);
    const seen: Map<string, number> = new Map<string, number>();
    material.pairs?.forEach((pair, number: number): void => {
      const place: ReadingPath = [...segments, "pairs", number];
      checkResponse(pair, place);
      const first: number | undefined = seen.get(pair.with);
      if (first !== undefined) {
        addFinding(report, {
          kind: "duplicate",
          segments: [...place, "with"],
          value: pair.with,
          expected: "One row for each other material",
          reason: `Row ${first} already states the answer against "${pair.with}".`,
          fix: "Remove one of both rows.",
        });
        return;
      }
      seen.set(pair.with, number);
      const other: number | undefined = names.materials.get(pair.with);
      if (other === undefined || other >= index) return;
      const back: number = rig.materials![other]!.pairs?.findIndex((
        one,
      ): boolean => one.with === material.id) ?? -1;
      if (back < 0) return;
      const theirs: IAutoMovieRigMaterial.IPair = rig.materials![other]!.pairs![back]!;
      for (const field of ["friction", "sliding", "restitution"] as const) {
        const [own, their] = [pair[field], theirs[field]];
        if (own === undefined || their === undefined || own === their) continue;
        addFinding(report, {
          told: true,
          kind: "conflict",
          segments: [...place, field],
          value: own,
          expected: `${their}, as materials.${other}.pairs.${back}.${field} states`,
          reason: `"${material.id}" and "${pair.with}" state different numbers for each other. Where both meet, the number of the side that is named first counts.`,
          fix: "State the measured number on one side alone.",
        });
      }
    });
  });

  /** Test the rows of an indentation test, which stand in place of one compliance. */
  function checkPressed(
    { id, pressed, compliance, maximumCompression }: IAutoMovieRigMaterial,
    segments: ReadingPath,
  ): void {
    if (pressed === undefined) return;
    const { area, rows, greatest, keeps } = pressed;
    const place: ReadingPath = [...segments, "pressed"];
    for (
      const [field, value] of
      [["compliance", compliance], ["maximumCompression", maximumCompression]] as const
    )
      if (value !== undefined)
        addFinding(report, {
          kind: "conflict",
          segments: [...segments, field],
          value,
          expected: `No ${field} beside "pressed"`,
          reason: `"${id}" states twice how it gives way.`,
          fix: "Keep the measured rows, or remove them.",
        });
    checkNumber(report, [...place, "area"], area, { above: 0, unit: "m²" });
    checkNumber(report, [...place, "keeps"], keeps, { least: 0, most: 1 });
    if (rows.length === 0)
      addFinding(report, {
        kind: "missing",
        segments: [...place, "rows"],
        expected: "One measured row at least",
        reason: `"${id}" states no force and no depth.`,
        fix: 'State a row, or remove "pressed".',
      });
    rows.forEach(({ force, depth }, index: number): void => {
      const before: IAutoMovieRigMaterial.IPressedRow | undefined = rows[index - 1];
      checkNumber(report, [...place, "rows", index, "force"], force, {
        above: 0,
        least: before?.force,
        unit: "N",
      });
      checkNumber(report, [...place, "rows", index, "depth"], depth, {
        above: before?.depth ?? 0,
        unit: "m",
      });
    });
    checkNumber(report, [...place, "greatest"], greatest, {
      above: 0,
      least: rows[rows.length - 1]?.depth,
      unit: "m",
    });
  }

  function checkResponse(
    { friction, sliding, restitution }: Pick<IAutoMovieRigMaterial, "friction" | "sliding" | "restitution">,
    segments: ReadingPath,
  ): void {
    checkNumber(report, [...segments, "friction"], friction, { least: 0 });
    checkNumber(report, [...segments, "sliding"], sliding, { least: 0 });
    checkNumber(report, [...segments, "restitution"], restitution, {
      least: 0,
      most: 1,
    });
  }
}
