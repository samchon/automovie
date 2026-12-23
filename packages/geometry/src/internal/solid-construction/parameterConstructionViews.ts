import type { IAutoMovieConstructionParameter } from "@automovie/interface";

import { pointConstructionViews } from "./pointConstructionViews";
import { vectorConstructionViews } from "./vectorConstructionViews";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";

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
