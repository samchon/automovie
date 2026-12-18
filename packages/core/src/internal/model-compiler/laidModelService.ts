import type { IAutoMovieModelShape } from "@automovie/interface";

import type { IModelContext } from "./IModelContext";
import type { IModelLaidService } from "./IModelLaidService";
import type { IModelMember } from "./IModelMember";
import { MODEL_LINE_SERVICE } from "./MODEL_LINE_SERVICE";
import { MODEL_STRUT_SERVICE } from "./MODEL_STRUT_SERVICE";
import { MODEL_FOLIAGE_SERVICE } from "./plants/MODEL_FOLIAGE_SERVICE";
import { MODEL_DRAPE_SERVICE } from "./shapes/MODEL_DRAPE_SERVICE";
import { MODEL_OVAL_SERVICE } from "./shapes/MODEL_OVAL_SERVICE";
import { MODEL_PLATE_SERVICE } from "./shapes/MODEL_PLATE_SERVICE";
import { MODEL_STRAP_SERVICE } from "./shapes/MODEL_STRAP_SERVICE";
import { MODEL_SKIN_SERVICE } from "./surfaces/MODEL_SKIN_SERVICE";
import type { IModelLaying } from "./IModelLaying";

/** The laying of a line or of a shape other parts place, or `null`. */
export function laidModelService(member: IModelMember): IModelLaying | null {
  if (member.line !== null) return bind(member, MODEL_LINE_SERVICE, member.line);
  const shape: IAutoMovieModelShape = member.element!.shape;
  switch (shape.type) {
    case "strut":
      return bind(member, MODEL_STRUT_SERVICE, shape);
    case "skin":
      return bind(member, MODEL_SKIN_SERVICE, shape);
    case "plate":
      return bind(member, MODEL_PLATE_SERVICE, shape);
    case "oval":
      return bind(member, MODEL_OVAL_SERVICE, shape);
    case "strap":
      return bind(member, MODEL_STRAP_SERVICE, shape);
    case "drape":
      return bind(member, MODEL_DRAPE_SERVICE, shape);
    case "foliage":
      return bind(member, MODEL_FOLIAGE_SERVICE, shape);
    case "assembly":
    case "bar":
    case "box":
    case "capsule":
    case "cone":
    case "convex":
    case "cylinder":
    case "dome":
    case "ellipsoid":
    case "extrusion":
    case "growth":
    case "loft":
    case "masonry":
    case "net":
    case "path":
    case "revolution":
    case "ring":
    case "sheet":
    case "sphere":
    case "stone":
    case "sweep":
    case "torus":
    case "track":
    case "tube":
    default:
      return null;
  }
}

function bind<Shape>(
  member: IModelMember,
  service: IModelLaidService<Shape>,
  shape: Shape,
): IModelLaying {
  return {
    reads: service.reads(shape),
    leaves: (context: IModelContext): boolean =>
      service.leaves?.(context, member, shape) ?? false,
    lay: (context: IModelContext): IModelLaidService.ILaid =>
      service.lay(context, member, shape),
  };
}
