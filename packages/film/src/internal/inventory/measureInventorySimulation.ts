import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  AutoMovieRenderMetric,
  IAutoMovieMeasureRenderSimulation,
} from "@automovie/interface";

import type { IFrameDrawable } from "../frame-drawables/IFrameDrawable";
import type { IFrameDrawableGap } from "../frame-drawables/IFrameDrawableGap";
import { listFrameDrawables } from "../frame-drawables/listFrameDrawables";

/**
 * Extend prior counts with what each drawable of the frame states, and name the
 * metrics that some of them leave without a number.
 *
 * No solve has to run, so a production is refused before its first step.
 */
export function measureInventorySimulation(
  props: IAutoMovieMeasureRenderSimulation.IProps,
): IAutoMovieMeasureRenderSimulation.IResult {
  const { subject, gaps, add, cite } = props;
  const sums: Partial<Record<AutoMovieRenderMetric, number>> = {};
  const lacking: Map<IFrameDrawableGap, string[]> = new Map();
  for (const { id, source, measure } of listFrameDrawables(subject)) {
    const { costs, materials, gap }: IFrameDrawable.IMeasure = measure();
    for (const metric of Object.keys(costs) as AutoMovieRenderMetric[]) {
      const cost: number | undefined = costs[metric];
      if (cost === undefined) continue;
      sums[metric] = (sums[metric] ?? 0) + cost;
      add(id, source, metric, cost);
    }
    for (const { material, owner, cited } of materials)
      cite(material, owner, source, cited);
    if (gap !== null)
      lacking.set(gap.law, [...(lacking.get(gap.law) ?? []), gap.subject]);
  }

  const missing: Set<AutoMovieRenderMetric> = new Set();
  for (const [{ metrics, status, reason, remedy }, subjects] of lacking) {
    const first: string = [...subjects].sort(
      AutoMovieGeometryText.compareCodeUnits,
    )[0]!;
    for (const metric of metrics) {
      missing.add(metric);
      gaps.push({
        metric,
        status,
        reason: reason(subjects.length, first),
        remedy,
      });
    }
  }
  return {
    triangles: props.triangles + (sums.triangles ?? 0),
    vertices: props.vertices + (sums.vertices ?? 0),
    drawCalls: props.drawCalls + (sums.drawCalls ?? 0),
    instanceSlots: props.instanceSlots + (sums.instanceSlots ?? 0),
    simulatedNodes: props.simulatedNodes + (sums.nodes ?? 0),
    simulatedBytes: sums.geometryBytes ?? 0,
    fluidCells: sums.fluidCells ?? 0,
    fluidParticles: sums.fluidParticles ?? 0,
    missing,
  };
}
