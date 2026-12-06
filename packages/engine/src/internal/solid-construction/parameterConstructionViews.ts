import type {
  IAutoMovieConstructionParameter,
  IAutoMovieSolidIntersection,
} from "@automovie/interface";

import { pointConstructionViews } from "./pointConstructionViews";
import { vectorConstructionViews } from "./vectorConstructionViews";

export function parameterConstructionViews(
  p: IAutoMovieConstructionParameter,
): IAutoMovieSolidIntersection.IParameter {
  switch (p.type) {
    case "phase":
      return { kind: "phase" };
    case "arc":
      return p.rail === "station"
        ? { kind: "arc", lean: true }
        : { kind: "arc" };
    case "angle":
      return {
        kind: "angle",
        centre: pointConstructionViews(p.centre),
        normal: vectorConstructionViews(p.normal),
        reference: vectorConstructionViews(p.reference),
      };
  }
}
