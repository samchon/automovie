import {
  IAutoMovieModelPart,
  type IAutoMovieProceduralSurface,
} from "@automovie/interface";

import type { IViolationAppendSurfaceItemsSink } from "../validation-diagnostics/IViolationAppendSurfaceItemsSink";
import type { IValidateMaterialProceduralProps } from "./IValidateMaterialProceduralProps";

/**
 * Admit a pattern piece and require UV0 on every part citing its material.
 */
export function validatePiece(
  piece: IAutoMovieProceduralSurface.IPiece,
  path: string,
  props: IValidateMaterialProceduralProps,
): void {
  const collector: IViolationAppendSurfaceItemsSink = props.collector;
  const at: string = `${path}.piece`;
  collector.positive(`${at}.tile.u`, piece.tile.u, "piece tile u");
  collector.positive(`${at}.tile.v`, piece.tile.v, "piece tile v");

  // The sheet is reached through the piece mesh's UV0.
  const checkUv0 = (part: IAutoMovieModelPart, index: number): void => {
    if (part.geometry.type !== "mesh" || part.geometry.mesh.uvs === null)
      collector.push(
        "type",
        part.geometry.type === "mesh"
          ? `${props.partsPath}[${index}].geometry.mesh.uvs`
          : `${props.partsPath}[${index}].geometry`,
        `material "${props.material.id}" samples a pattern piece's sheet, so a part citing it needs a mesh with UV0`,
        part.geometry.type === "mesh" ? null : part.geometry.type,
      );
  };
  if (props.partsByMaterial !== undefined) {
    const matching = props.partsByMaterial.get(props.material.id);
    if (matching !== undefined)
      for (let i: number = 0; i < matching.length; ++i) {
        const entry = matching[i]!;
        checkUv0(entry.part, entry.index);
      }
    return;
  }
  props.parts.forEach((part: IAutoMovieModelPart, index: number): void => {
    if (part.material === props.material.id) checkUv0(part, index);
  });
}
