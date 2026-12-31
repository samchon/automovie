import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { ICourseLine } from "../model-form/ICourseLine";
import type { IModelForm } from "../model-form/IModelForm";
import { convexForm } from "../model-form/convexForm";
import { pathCourse } from "../model-form/pathCourse";
import { trackSegments } from "../model-form/trackSegments";
import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";
import { planPieces } from "./planPieces";

/**
 * Build the solid that a closed outline leaves on its way between two distances.
 *
 * @param outline Its corners in order round it, in the plane across the way.
 * @param segments Straight lengths of every span of the path, or the fewest that keep
 *   the outline on its course.
 * @param tell Hears of an outline that crosses itself, whose parts are then built.
 */
export function carrierRun(
  table: ISpatialPathTable, outline: readonly IAutoMovieVector2[], from: number, to: number,
  segments: number = trackSegments(table, outline),
  tell?: (reason: string) => void,
): IModelForm[] {
  const parts: IAutoMovieVector3[][] = planPieces(
    outline.map(({ x, y }) => ({ x, y: 0, z: y })),
    [],
    "section",
    tell,
  );
  const ring = ({ locate }: ICourseLine.IPlace): IAutoMovieVector3[][] =>
    parts.map((part) => part.map(({ x, z }) => locate({ x, y: z })));
  const forms: IModelForm[] = [];
  const axial = weldDistance(table.length);
  for (const { start, end, at } of pathCourse(table).pieces) {
    if (Math.min(end, to) - Math.max(start, from) <= axial) continue;
    // Doorways can also end on an interior cut. Keep the actual end rings
    // and omit any subdivision that would coincide with either of them.
    const tol = axial / (end - start);
    const first: number = Math.max(0, (from - start) / (end - start));
    const last: number = Math.min(1, (to - start) / (end - start));
    let before: IAutoMovieVector3[][] = ring(at(first));
    for (let i: number = 1; i <= segments; ++i) {
      const share: number = last - i / segments <= tol ? last : i / segments;
      if (share - first <= tol && share !== last) continue;
      const after: IAutoMovieVector3[][] = ring(at(share));
      for (const [j, part] of before.entries())
        forms.push(convexForm([...part, ...after[j]!]));
      if (share >= last) break;
      before = after;
    }
  }
  return forms;
}
