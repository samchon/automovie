import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { roundSection } from "../container-geometry/roundSection";
import { roundedPanel } from "../table-geometry/roundedPanel";

/**
 * Dress exposed panels, turned stock and segmented treads in their own frames.
 *
 * The castor crowns and grips retain their full diameter in the middle.
 * An eighth of the short side gives the edge roll on the boards and fittings.
 * Keep the bore of a wheel open and the six flats of a socket or nut distinct
 * by easing the edges of its original cells.
 */
export function drawRunningGear<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  detail: Detail.TMode | undefined,
  bar?: string,
  span?: D,
): IAutoMovieModelDeclaration<Id, D> {
  if (detail !== "high") return model;
  const drawings: IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] = [];
  for (const { id, shape, envelope, opacity } of model.parts) {
    if (envelope || opacity === 0) continue;
    if (shape.type === "box") {
      drawings.push({ part: id, form: roundedPanel<D>(shape.width, shape.height, shape.depth, 1 / 8) });
    } else if (shape.type === "cylinder" ||
        (shape.type === "strut" && id === bar && span !== undefined && shape.radius !== undefined)) {
      const length: IAutoMovieModelDeclaration.IExpression<D> =
        shape.type === "cylinder" ? shape.height : { dimension: span! };
      // A weight-based strut has no stated radius until the model is compiled.
      if (typeof shape.radius === "object" && "density" in shape.radius) continue;
      const radius: IAutoMovieModelDeclaration.IExpression<D> = shape.radius!;
      const end: IAutoMovieModelDeclaration.IExpression<D> = scaled(7 / 8, radius);
      drawings.push({
        part: id,
        form: Sketch.loft<D>([
          roundSection(scaled(-0.5, length), end),
          roundSection(0, radius),
          roundSection(scaled(0.5, length), end),
        ]),
      });
    } else if ((shape.type === "ring" && id === "tyre") ||
        (shape.type === "tube" && shape.segments === 6 &&
          shape.stations.every((row: (typeof shape.stations)[number]): boolean => row.inner === undefined))) {
      drawings.push({ part: id, form: { type: "truncate", share: 1 / 8 } });
    }
  }
  return Detail.apply(model, { detail, drawings });
}
