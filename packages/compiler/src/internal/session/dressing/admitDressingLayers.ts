import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { dressingFinding } from "./dressingFinding";

/** Collect independent support and material failures in dressing order. */
export function admitDressingLayers(
  layers: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const ids: Set<string> = new Set();
  for (const [index, layer] of layers.entries()) {
    function invalid(path: string[], expected: string): void {
      errors.push(
        dressingFinding(
          "human.layers",
          "range",
          ["layers", index, ...path],
          expected,
          "Invalid garment support.",
        ),
      );
    }
    if (!layer.id.trim() || ids.has(layer.id))
      errors.push(dressingFinding("human.layers", "duplicate", ["layers", index, "id"],
        "a unique nonempty layer id", "Ambiguous layer identity.", layer.id));
    ids.add(layer.id);
    if (layer.color !== undefined && !/^#[0-9a-f]{6}$/iu.test(layer.color))
      invalid(["color"], "an opaque #RRGGBB colour");
    if (!layer.fabric.id.trim())
      invalid(["fabric", "id"], "a nonempty fabric id");
    for (
      const key of
      ["density", "thickness", "warp", "weft", "shear", "bending"] as const
    )
      if (layer.fabric[key] <= 0)
        invalid(["fabric", key], "a positive material property");
    if (layer.fabric.friction < 0)
      invalid(["fabric", "friction"], "nonnegative contact friction");
    if (layer.fabric.damping < 0)
      invalid(["fabric", "damping"], "nonnegative retardation in seconds");
    if (
      layer.clearance < layer.fabric.thickness / 2
    )
      invalid(["clearance"], "clearance of at least half the fabric thickness");
    if (layer.stretch < 0) invalid(["stretch"], "nonnegative stretch");
    const point: IAutoMovieVector3 | undefined = "type" in layer.at
      ? layer.at.offset
      : layer.at;
    // The support distance can overflow even with representable coordinates.
    if (
      point &&
      AutoMovieGeometryMath.hypot(point.x, point.y, point.z) === Infinity
    )
      invalid(["at"], "a finite support position");
  }
  return errors;
}
