import type {
  IAutoMovieCompilerRegistry, IAutoMovieModelPoint, IAutoMovieModelReader,
  IAutoMovieModelShape, IAutoMovieResult, IAutoMovieVector3,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { patternForms } from "../model-pattern/patternForms";
import { growthForm } from "../model-vegetation/growthForm";
import { FormFailure } from "./FormFailure";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";
import { extrudedForms } from "./extrudedForms";
import { linearForms } from "./linearForms";
import { loftForms } from "./loftForms";
import { masonryForms } from "./masonryForms";
import { meshForm } from "./meshForm";
import { netForm } from "./netForm";
import { ovalForm } from "./ovalForm";
import { primitiveForm } from "./primitiveForm";
import { radialForms } from "./radialForms";
import { stoneForm } from "./stoneForm";
import { trackForm } from "./trackForm";

export function modelForms({ shape, physical }: {
  readonly shape: IAutoMovieModelShape;
  readonly physical: boolean;
}): IAutoMovieResult<readonly IModelForm[], IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  if (shape.type === "box" || shape.type === "cone" || shape.type === "sphere" ||
    shape.type === "capsule" || shape.type === "cylinder") {
    const errors: IAutoMovieCompilerRegistry.IRelative<"range">[] = [];
    for (const name of ["width", "height", "depth", "radius"] as const) {
      if (!(name in shape)) continue;
      const value: unknown = Reflect.get(shape, name);
      if (typeof value !== "number" || value <= 0)
        errors.push(familyFinding("model.form", "range", [name], null,
          `Expected a positive ${name}.`, "Supply a positive measurement in metres."));
    }
    if (errors.length) return { success: false, value: null, errors };
  }
  try {
    switch (shape.type) {
      case "box":
      case "sphere":
      case "capsule":
      case "cylinder":
      case "cone": return { success: true, value: [primitiveForm(shape)] };
      case "mesh":
      case "sheet":
      case "revolution":
      case "sweep": return { success: true, value: [meshForm(shape, physical)] };
      case "growth":
        if (physical) throw new RangeError("Wood growth is a drawing and needs an independent collider");
        return { success: true, value: [growthForm(shape)] };
      case "oval": return { success: true, value: [ovalForm(shape)] };
      case "stone": return { success: true, value: [stoneForm(shape)] };
      case "net": return { success: true, value: [netForm(shape)] };
      case "track": return { success: true, value: [trackForm(shape)] };
      case "bar":
      case "path":
      case "strut":
      case "plate": return { success: true, value: linearForms(shape) };
      case "tube":
      case "ring":
      case "torus":
      case "ellipsoid":
      case "dome": return { success: true, value: radialForms(shape) };
      case "convex": return { success: true, value: [convexForm(
        shape.points.map((p: IAutoMovieModelPoint): IAutoMovieVector3 => {
          if ("part" in p) throw new RangeError("Resolve all convex hull anchors before construction");
          return p;
        }),
      )] };
      case "extrusion": return { success: true, value: extrudedForms(shape) };
      case "loft": return { success: true, value: loftForms(shape) };
      case "masonry": return { success: true, value: masonryForms(shape) };
      case "pattern": {
        const element: ReturnType<typeof modelForms> = modelForms({ shape: shape.element, physical });
        if (!element.success) return { ...element, errors: element.errors.map((item) =>
          ({ ...item, via: [{ segments: ["element"] }, ...(item.via ?? [])] })) };
        return { success: true, value: patternForms(shape, physical, element.value) };
      }
      case "assembly":
      case "drape":
      case "foliage":
      case "skin":
      case "strap": return { success: false, value: null, errors: [familyFinding("model.form", "unsupported",
        ["type"], shape.type, "This form has no independent verified material construction.",
        "Supply its resolved drawing and physical cells separately.")] };
    }
  } catch (error) {
    if (error instanceof FormFailure) return { success: false, value: null, errors: error.errors };
    if (!(error instanceof RangeError)) throw error;
    return { success: false, value: null, errors: [familyFinding("model.form", "range", [], shape.type,
      error.message, "Correct the dimensions, topology or placement of this form.")] };
  }
}
