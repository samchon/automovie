import type {
  IAutoMovieGeometry,
  IAutoMovieRealizeBicubicAtlas64,
  IAutoMovieRealizeGeometry,
} from "@automovie/interface";

import { realizeBicubicAtlas64 } from "../bicubic-atlas/realizeBicubicAtlas64";
import { tessellateToMesh } from "./tessellateToMesh";

export function realizeGeometry(
  geometry: IAutoMovieGeometry,
  requirement: "complete" | "display" = "display",
): IAutoMovieRealizeGeometry.IResult {
  switch (geometry.type) {
    case "primitive":
      return {
        mesh: tessellateToMesh(geometry.shape),
        complete: true,
        diagnostics: [],
      };
    case "mesh":
      return { mesh: geometry.mesh, complete: true, diagnostics: [] };
    case "bicubic-atlas": {
      const realized: IAutoMovieRealizeBicubicAtlas64.IResult =
        realizeBicubicAtlas64(geometry);
      if (requirement === "complete" && !realized.complete)
        throw new Error(
          `Bicubic atlas processing is incomplete: ${realized.diagnostics.join("; ")}`,
        );
      return realized;
    }
    default:
      throw new Error("Unknown public geometry recipe");
  }
}
