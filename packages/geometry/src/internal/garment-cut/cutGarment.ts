import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSpan,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
import type { ICutChart } from "./ICutChart";
import type { ICutInput } from "./ICutInput";
import { cutAmount } from "./cutAmount";
import { cutCoordinates } from "./cutCoordinates";
import { cutOutline } from "./cutOutline";
import { cutPresent } from "./cutPresent";
import { cutWidth } from "./cutWidth";
import { evaluateFigures } from "./evaluateFigures";
import { fitPanels } from "./fitPanels";
import { sewPanels } from "./sewPanels";

export function cutGarment(input: ICutInput): IAutoMovieResult<
  IAutoMovieGarmentCut, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null
> {
  const { garment } = input;
  const invalid = finiteInputs("garment.cut", garment);
  if (invalid.length) return { success: false, value: null, errors: invalid };
  const figures: ReturnType<typeof evaluateFigures> = evaluateFigures(input);
  if (!figures.success) return figures;
  const values: Map<string, number> = figures.value;
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  let path: (string | number)[] = ["pieces"];
  try {
    if (garment.spacing !== undefined && !(garment.spacing > 0 && Number.isFinite(garment.spacing)))
      errors.push(familyFinding("garment.cut", "range", ["spacing"], null,
        "Invalid material spacing.", "Choose a positive finite spacing in metres."));
    if (garment.density !== null && !(garment.density > 0 && Number.isFinite(garment.density)))
      errors.push(familyFinding("garment.cut", "range", ["density"], null,
        "Invalid areal density.", "Choose a positive density in kg per square metre or null for flat pieces."));
    const charts: Map<string, ICutChart> = fitPanels(garment, values);
    const panels: IAutoMovieGarmentPanel[] = [];
    const outlines: IAutoMovieGarmentCut.IOutline[] = [];
    const placements: Map<string, IAutoMovieGarmentCut.IPlacement> = new Map();
    const openings: Map<string, number> = new Map();
    for (const [id, chart] of charts) {
      path = ["pieces", panels.length, "runs"];
      panels.push(chart.panel);
      outlines.push(cutOutline(chart.panel));
      if (chart.placement) placements.set(id, chart.placement);
      for (const edge of chart.panel.edges)
        if (edge.opening !== undefined) {
          const length: number = (openings.get(edge.opening) ?? 0) + chart.lengths.get(edge.id)!;
          if (!Number.isFinite(length)) {
            const run: number = garment.pieces[panels.length - 1]!.runs.findIndex((r) => r.id === edge.id);
            errors.push(familyFinding("garment.cut", "range", [...path, run, "opening"], edge.opening,
              "The total rim length overflowed.", "Reduce the lengths of the runs on this opening."));
          }
          openings.set(edge.opening, length);
        }
    }
    const { read } = cutCoordinates(values, new Map());
    for (const [i, limit] of (garment.limits ?? []).entries()) {
      path = ["limits", i];
      if (!cutPresent(values, limit.when)) continue;
      const value: number = typeof limit.value === "object" && "across" in limit.value
        ? cutWidth(limit.value, charts, values) : read(limit.value);
      if (!Number.isFinite(value)
          || (limit.above !== undefined && value <= cutAmount(values, limit.above))
          || (limit.below !== undefined && value >= cutAmount(values, limit.below))
          || (limit.minimum !== undefined && value < cutAmount(values, limit.minimum))
          || (limit.maximum !== undefined && value > cutAmount(values, limit.maximum)))
        errors.push(familyFinding("garment.cut", "range", path, Number.isFinite(value) ? value : null,
          limit.reason, `Adjust ${limit.path} to the specified range.`));
    }
    for (const [i, hold] of (garment.holds ?? []).entries())
      if (!openings.has(hold.opening) || !((hold.depth ?? 0) >= 0))
        errors.push(familyFinding("garment.cut", "reference", ["holds", i], hold.opening,
          "The support has no matching rim or has negative depth.", "Select a cut opening and a nonnegative depth."));
    for (const [i, passage] of (garment.passages ?? []).entries())
      if (!(passage.girth > 0 && (openings.get(passage.opening) ?? 0) >= passage.girth))
        errors.push(familyFinding("garment.cut", "range", ["passages", i], openings.get(passage.opening) ?? null,
          "The finished rim does not admit the specified girth.", "Provide a positive girth and sufficient opening length."));
    if (errors.length) return { success: false, value: null, errors };
    path = ["seams"];
    const seams: IAutoMovieGarmentSeam[] = garment.seams.map(
      (seam: IAutoMovieGarmentSeam): IAutoMovieGarmentSeam => ({
        ...seam, a: seam.a.filter(active), b: seam.b.filter(active),
      }),
    );
    const closures = garment.closures ?? [];
    const sewn: ReturnType<typeof sewPanels> = sewPanels(panels, seams, closures, garment.density, garment.spacing);
    return { success: true, value: {
      name: garment.name, pattern: { panels: sewn.panels }, outlines, solution: Object.fromEntries(values),
      seams, closures, density: garment.density, topology: sewn.topology,
      holds: garment.holds ?? [], placements: Object.fromEntries(placements),
    } };
  } catch (error) {
    if (!(error instanceof RangeError) && !(error instanceof Error &&
      error.message === "polygon triangulation could not find a valid ear")) throw error;
    errors.push(familyFinding("garment.cut", "range", path, null, error.message,
      "Adjust the named dimensions or runs to make the stitch lines and seam correspondences consistent."));
    return { success: false, value: null, errors };
  }

  function active(span: IAutoMovieGarmentSpan): boolean {
    return cutPresent(values, span.when);
  }
}
