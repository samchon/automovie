import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { convexForm } from "../model-form/convexForm";
import { trackSegments } from "../model-form/trackSegments";
import { preparePoint } from "../rigid-transforms/rigidTransform";
import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";
import { spatialFrame } from "../spatial-path/spatialFrame";
import { planPieces } from "./planPieces";

/**
 * Build the solid that a closed outline leaves on its way between two distances.
 *
 * @param outline Its corners in order round it, in the plane across the way.
 * @param segments Straight lengths of every span of the path, or the fewest that keep
 *   the outline on its course.
 */
export function carrierRun(
  table: ISpatialPathTable, outline: readonly IAutoMovieVector2[], from: number, to: number,
  segments: number = trackSegments(table, outline),
): IModelForm[] {
  const cuts: number[] = [from];
  let start: number = 0;
  for (const end of table.ends) {
    for (let i: number = 1; i <= segments; ++i) {
      const cut: number = i === segments
        ? end
        : start + (end - start) * i / segments;
      if (cut > cuts.at(-1)! && cut < to) cuts.push(cut);
    }
    start = end;
  }
  cuts.push(to);
  const pieces: IAutoMovieVector3[][] = planPieces(
    outline.map(({ x, y }) => ({ x, y: 0, z: y })),
  );
  const forms: IModelForm[] = [];
  let before = ring(from);
  for (const cut of cuts.slice(1)) {
    const after = ring(cut);
    for (const [i, piece] of before.entries())
      forms.push(convexForm([...piece, ...after[i]!]));
    before = after;
  }
  return forms;

  function ring(distance: number): IAutoMovieVector3[][] {
    const point = preparePoint(spatialFrame(table, distance));
    return pieces.map((piece) => piece.map(({ x, z }) => point({ x, y: z, z: 0 })));
  }
}
