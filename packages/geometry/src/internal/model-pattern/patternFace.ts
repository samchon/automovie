import type {
  IAutoMovieModelEdge,
  IAutoMovieModelShape,
  IAutoMovieModelShapeExtrusion,
  IAutoMoviePlanarRegion,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { extrudedForms } from "../model-form/extrudedForms";
import { extrusionRings } from "../model-form/extrusionRings";
import { meshForm } from "../model-form/meshForm";
import { outlinePoints } from "../model-form/outlinePoints";
import type { IPatternFace } from "./IPatternFace";

/** The face an area cuts, of a shape that has one section square to it all through. */
export function patternFace(
  shape: IAutoMovieModelShape,
  moments: boolean = true,
): IPatternFace {
  if (shape.type === "box") {
    const x: number = shape.width / 2;
    const y: number = shape.height / 2;
    return {
      region: {
        outer: [
          { x: -x, y: -y },
          { x, y: -y },
          { x, y },
          { x: -x, y },
        ],
      },
      build: extrude(shape.depth, shape.edge),
    };
  }
  if (shape.type === "extrusion" && shape.depth !== undefined) {
    const { outer, holes }: Omit<IAutoMovieModelShapeExtrusion, "wall"> = extrusionRings(
      shape,
    );
    return {
      region: {
        outer: outlinePoints(outer),
        holes: (holes ?? []).map(outlinePoints),
      },
      build: extrude(shape.depth, shape.edge),
    };
  }
  if (shape.type === "sheet") return {
    region: { outer: outlinePoints(shape.outline), holes: (shape.holes ?? []).map(outlinePoints) },
    build: ({ outer, holes }) => [
      meshForm({ type: "sheet", outline: outer, holes: holes ?? [] }, undefined, undefined, moments),
    ],
  };
  throw new RangeError(
    `The edge of an area cuts a box, a sheet or an extrusion with a depth. Keep a ${shape.type} whole, or leave it out, by the edge "whole"`,
  );

  function extrude(
    depth: number,
    edge: IAutoMovieModelEdge | undefined,
  ): (
    part: IAutoMoviePlanarRegion,
  ) => readonly IModelForm[] {
    return ({ outer, holes }) => extrudedForms({
      type: "extrusion",
      outer,
      holes: holes ?? [],
      depth,
      ...(edge && { edge }),
    }, undefined, moments);
  }
}
