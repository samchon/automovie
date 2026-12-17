import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelShape,
} from "@automovie/interface";

import type { IModelForm } from "./IModelForm";
import type { IModelSolid } from "./IModelSolid";
import { formModelGrowth } from "./plants/formModelGrowth";
import { createModelCell } from "./shapes/createModelCell";
import { createModelPrimitive } from "./shapes/createModelPrimitive";
import { drawModelExtrusion } from "./shapes/drawModelExtrusion";
import { formModelDome } from "./shapes/formModelDome";
import { formModelEllipsoid } from "./shapes/formModelEllipsoid";
import { formModelExtrusion } from "./shapes/formModelExtrusion";
import { formModelLoft } from "./shapes/formModelLoft";
import { formModelMasonry } from "./shapes/formModelMasonry";
import { formModelNet } from "./shapes/formModelNet";
import { formModelPath } from "./shapes/formModelPath";
import { formModelRevolution } from "./shapes/formModelRevolution";
import { formModelRound } from "./shapes/formModelRound";
import { formModelSheet } from "./shapes/formModelSheet";
import { formModelStone } from "./shapes/formModelStone";
import { formModelSweep } from "./shapes/formModelSweep";
import { formModelTaper } from "./shapes/formModelTaper";
import { formModelTorus } from "./shapes/formModelTorus";
import { formModelTrack } from "./shapes/formModelTrack";
import { formModelTube } from "./shapes/formModelTube";
import { readModelPoint } from "./shapes/readModelPoint";
import { stationModelLimb, type IModelLimb } from "./shapes/stationModelLimb";
import { stationModelLoft } from "./shapes/stationModelLoft";
import { stationModelPath } from "./shapes/stationModelPath";
import { stationModelTaper } from "./shapes/stationModelTaper";
import { stateModelStation } from "./stateModelStation";

/** A shape whose form depends on nothing but itself. */
export type ModelOwnShape = Exclude<
  IAutoMovieModelShape,
  {
    type:
      | "strut"
      | "plate"
      | "oval"
      | "strap"
      | "drape"
      | "foliage"
      | "skin"
      | "assembly";
  }
>;

/**
 * Call the service of a shape that depends on nothing but itself.
 *
 * @param turns The turns of a coiled torus, from {@link windModelTorus}.
 * @param drawn Whether an extrusion is only drawn, without solids.
 * @throws {Error} If the shape bounds no volume or its input is invalid; the
 *   message completes a sentence about the part.
 */
export function formModelShape(
  shape: ModelOwnShape,
  turns: number = 1,
  drawn: boolean = false,
): IModelForm {
  switch (shape.type) {
    case "path":
      return {
        ...solid(formModelPath(shape)),
        station: stateModelStation("arc", (at) => stationModelPath(shape, at)),
      };
    case "convex":
      return solid([createModelCell(shape.points.map(readModelPoint))]);
    case "extrusion":
      return {
        ...(drawn ? drawModelExtrusion(shape) : solid(formModelExtrusion(shape))),
        limb: (request: IAutoMovieModelAnchor.ILimb): IModelLimb =>
          stationModelLimb(shape, request),
      };
    case "loft":
      return {
        ...solid(formModelLoft(shape)),
        station: stateModelStation("section", (at) =>
          stationModelLoft(shape, at),
        ),
      };
    case "tube":
      return solid(formModelTube(shape));
    case "ring":
      return solid(formModelRound(shape, [shape.profile], false));
    case "revolution":
      return formModelRevolution(shape);
    case "sweep":
      return formModelSweep(shape);
    case "bar":
      return {
        ...solid(formModelTaper(shape)),
        station: stateModelStation("at", (at) => stationModelTaper(shape, at)),
      };
    case "ellipsoid":
      return solid([formModelEllipsoid(shape)]);
    case "stone":
      return solid([formModelStone(shape)]);
    case "dome":
      return solid(formModelDome(shape));
    case "sheet":
      return formModelSheet(shape);
    case "torus":
      return solid(formModelTorus(shape, turns));
    case "net":
      return formModelNet(shape);
    case "track":
      return formModelTrack(shape);
    case "growth":
      return formModelGrowth(shape);
    case "masonry":
      return formModelMasonry(shape);
    default:
      return solid([createModelPrimitive(shape)]);
  }
}

function solid(solids: readonly IModelSolid[]): IModelForm {
  return { solids, drawn: null, surface: null, nested: null };
}
