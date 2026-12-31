import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform";
import { cross, subtract } from "../vectors/vector3";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";

/** A complete prism has a local plan. Other rooms use the faces crossing a vertical column. */
export function prepareRegionContains(
  record: IEnvironmentRegionRecord,
): (point: IAutoMovieVector3) => boolean {
  const { planOuter, planHoles, yRange } = record;
  if (planOuter && yRange) {
    const local = prepareLocalPoint(record.frame);
    const plan = { outer: planOuter, holes: planHoles };
    return (world) => {
      const p = local(world);
      return p.y >= yRange[0] && p.y <= yRange[1] && inPlanarRegion({ x: p.x, y: p.z }, plan);
    };
  }

  const project = ({ x, z }: IAutoMovieVector3): IAutoMovieVector2 => ({ x, y: z });
  const planes = (record.boundaryFaces ?? record.faces).flatMap(({ normal, outline, holes }) => {
    if (!normal.y || outline.length < 3) return [];
    return [{ normal, origin: outline[0]!, plan: { outer: outline.map(project), holes: holes.map((h) => h.map(project)) } }];
  });
  const caps = record.boundaryFaces ? [] : record.openSides.flatMap(({ outline }) => {
    if (!outline || outline.length < 3) return [];
    const origin = outline[0]!;
    const normal = cross(subtract(outline[1]!, origin), subtract(outline[2]!, origin));
    return normal.y ? [{ normal, origin, plan: { outer: outline.map(project) } }] : [];
  });
  const epsilon = weldDistance(record.bounds.max.y - record.bounds.min.y);
  return (point) => {
    const planPoint = project(point);
    // The nearest crossing below the probe is a floor inside and a ceiling outside.
    // A virtual cap closes an open sweep for membership alone.
    let below: number = -Infinity;
    let above: number = Infinity;
    let overFloor: boolean = false;
    let underCeiling: boolean = false;
    for (const { normal, origin, plan } of planes) {
      if (!inPlanarRegion(planPoint, plan)) continue;
      const dy = origin.y - point.y +
        ((origin.x - point.x) * normal.x + (origin.z - point.z) * normal.z) / normal.y;
      if (Math.abs(dy) <= epsilon) return true;
      if (dy < 0 && dy > below) {
        below = dy;
        overFloor = normal.y > 0;
      } else if (dy > 0 && dy < above) {
        above = dy;
        underCeiling = normal.y < 0;
      }
    }
    if (!caps.length) return below > -Infinity ? overFloor : underCeiling;
    let crossed: number = 0;
    for (const { normal, origin, plan } of caps) {
      if (!inPlanarRegion(planPoint, plan)) continue;
      const dy = origin.y - point.y +
        ((origin.x - point.x) * normal.x + (origin.z - point.z) * normal.z) / normal.y;
      if (Math.abs(dy) <= epsilon) return true;
      if (dy > below && dy < 0) ++crossed;
    }
    return overFloor !== (crossed % 2 === 1);
  };
}
