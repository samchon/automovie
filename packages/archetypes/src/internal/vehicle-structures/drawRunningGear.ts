import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { roundSection } from "../container-geometry/roundSection";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { roundedPanel } from "../table-geometry/roundedPanel";

/**
 * Dress exposed panels, turned stock and segmented treads in their own frames.
 *
 * An eighth of the short side gives the edge roll on the boards and fittings.
 * Keep the bore of a wheel open and the six flats of a socket or nut distinct
 * by easing the edges of its original cells.
 */
export function drawRunningGear<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): IAutoMovieModelDeclaration<Id, D> {
  if (detail !== "high") return model;
  const drawings: IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] = [];
  for (const { id, shape, envelope, opacity } of model.parts) {
    if (envelope || opacity === 0) continue;
    if (shape.type === "box" && id === "saddle")
      drawings.push({ part: id, form: APPARATUS_DRESSES.treadY });
    else if (shape.type === "strut" && (id === "bar" || id === "crank-grip"))
      drawings.push({ part: id, form: id === "bar" ? APPARATUS_DRESSES.twoGrips : APPARATUS_DRESSES.grip });
    else if (shape.type === "strut" && (id === "flange" || id === "pilot"))
      drawings.push({ part: id, form: id === "flange" ? ROUND_DRESSES.rimmedDisc : ROUND_DRESSES.bar });
    else if (shape.type === "tube" && id === "clamp")
      drawings.push({ part: id, form: ROUND_DRESSES.easedRing });
    else if (shape.type === "box") {
      drawings.push({
        part: id,
        form: roundedPanel<D>(shape.width, shape.height, shape.depth, 1 / 8),
      });
    } else if (shape.type === "cylinder") {
      const { radius, height } = shape;
      const end: IAutoMovieModelDeclaration.IExpression<D> = scaled(
        7 / 8,
        radius,
      );
      drawings.push({
        part: id,
        form: AutoMovieArchetypeSketch.loft<D>([
          roundSection(scaled(-0.5, height), end),
          roundSection(0, radius),
          roundSection(scaled(0.5, height), end),
        ]),
      });
    } else if (shape.type === "tube" && shape.segments === 6 &&
        shape.stations.every((row: (typeof shape.stations)[number]): boolean => row.inner === undefined)) {
      drawings.push({ part: id, form: { type: "truncate", share: 1 / 8 } });
    }
  }
  return AutoMovieArchetypeDetail.apply(model, { detail, drawings });
}
