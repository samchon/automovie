import {
  IAutoMovieMaterial,
  type IAutoMovieColor,
  type IAutoMovieProceduralSurface,
  type IAutoMovieValidateMaterialProcedural,
  type IAutoMovieViolationAppendSurfaceItemsSink,
} from "@automovie/interface";

import { AutoMovieEngineValidation } from "../../validation/AutoMovieEngineValidation";
import { DIRECTIONAL } from "./DIRECTIONAL";
import { validatePiece } from "./validatePiece";

/**
 * Admit one material's procedural surface: a safe-integer seed within [0, 2⁵³
 * − 1], a positive scale, two linear colours, two roughness values within [0,
 * 1], a nonnegative relief, an axis exactly when the kind is directional, and
 * a pattern piece's positive tile lengths.
 *
 * A material that also binds `baseColorTexture` or `metallicRoughnessTexture`
 * is refused at `procedural`, since both would state its colour and
 * roughness. A piece samples its sheet through UV0, so every part citing a
 * material whose surface has a piece must be a mesh with UV0. An absent
 * surface is left alone.
 */
export function validateMaterialProcedural(
  props: IAutoMovieValidateMaterialProcedural.IProps,
): void {
  const material: IAutoMovieMaterial = props.material;
  const collector: IAutoMovieViolationAppendSurfaceItemsSink = props.collector;
  const surface: IAutoMovieProceduralSurface | undefined = material.procedural;
  if (surface === undefined) return;
  const path: string = `${props.path}.procedural`;
  if (
    (material.baseColorTexture ?? null) !== null ||
    (material.metallicRoughnessTexture ?? null) !== null
  )
    collector.push(
      "type",
      path,
      "a procedural surface states base colour and roughness, so the material may not also bind baseColorTexture or metallicRoughnessTexture",
      surface.kind,
    );
  if (surface.seed < 0 || surface.seed > 4294967295)
    collector.push(
      "range",
      `${path}.seed`,
      "procedural seed must be a safe integer within [0, 4294967295]",
      surface.seed,
    );
  collector.positive(`${path}.scale`, surface.scale, "procedural scale");
  surface.colors.forEach((color: IAutoMovieColor, index: number): void =>
    AutoMovieEngineValidation.validateColor(
      color,
      `${path}.colors[${index}]`,
      collector,
    ),
  );
  collector.range(
    `${path}.roughness.atZero`,
    surface.roughness.atZero,
    0,
    1,
    "procedural roughness",
  );
  collector.range(
    `${path}.roughness.atOne`,
    surface.roughness.atOne,
    0,
    1,
    "procedural roughness",
  );
  collector.range(
    `${path}.relief`,
    surface.relief,
    0,
    Infinity,
    "procedural relief",
  );
  const directional: boolean = DIRECTIONAL.includes(surface.kind);
  if (surface.axis === undefined) {
    if (directional)
      collector.push(
        "type",
        `${path}.axis`,
        `a ${surface.kind} surface needs an axis`,
        undefined,
      );
  } else if (!directional)
    collector.push(
      "type",
      `${path}.axis`,
      "only wood, fabric and brushedMetal surfaces take an axis",
      surface.axis,
    );
  else collector.direction(`${path}.axis`, surface.axis, "procedural axis");
  if (surface.piece !== undefined) validatePiece(surface.piece, path, props);
}
