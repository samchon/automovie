import type {
  IAutoMovieProceduralSurface,
  IAutoMovieValidateMaterialProcedural,
  IAutoMovieViolationAppendSurfaceItemsSink,
} from "@automovie/interface";
import { IAutoMovieModelPart } from "@automovie/interface";

/*
 * Admit a pattern piece and require UV0 on every part citing its material.
 */
export function validatePiece(
  piece: IAutoMovieProceduralSurface.IPiece,
  path: string,
  props: IAutoMovieValidateMaterialProcedural.IProps,
): void {
  const collector: IAutoMovieViolationAppendSurfaceItemsSink = props.collector;
  const at: string = `${path}.piece`;
  collector.positive(`${at}.tile.u`, piece.tile.u, "piece tile u");
  collector.positive(`${at}.tile.v`, piece.tile.v, "piece tile v");

  // The sheet is reached through the piece mesh's UV0.
  props.parts.forEach((part: IAutoMovieModelPart, index: number): void => {
    if (
      part.material === props.material.id &&
      (part.geometry.type !== "mesh" || part.geometry.mesh.uvs === null)
    )
      collector.push(
        "type",
        part.geometry.type === "mesh"
          ? `${props.partsPath}[${index}].geometry.mesh.uvs`
          : `${props.partsPath}[${index}].geometry`,
        `material "${props.material.id}" samples a pattern piece's sheet, so a part citing it needs a mesh with UV0`,
        part.geometry.type === "mesh" ? null : part.geometry.type,
      );
  });
}
