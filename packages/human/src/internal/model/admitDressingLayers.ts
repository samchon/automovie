import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieDressing,
  IAutoMovieModelReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Collect independent support and material failures in dressing order. */
export function admitDressingLayers(
  layers: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing["layers"]>,
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const ids: Set<string> = new Set();
  for (const [index, layer] of layers.entries()) {
    function invalid(path: string[], expected: string): void {
      errors.push(
        humanFinding(
          "human.layers",
          "range",
          ["layers", index, ...path],
          expected,
          "Invalid garment support.",
        ),
      );
    }
    if (!layer.id.trim() || ids.has(layer.id))
      errors.push(humanFinding("human.layers", "duplicate", ["layers", index, "id"],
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
      if (!(layer.fabric[key] > 0 && Number.isFinite(layer.fabric[key])))
        invalid(["fabric", key], "a positive finite material property");
    if (!(layer.fabric.damping >= 0 && Number.isFinite(layer.fabric.damping)))
      invalid(["fabric", "damping"], "nonnegative finite retardation in seconds");
    if (
      !(Number.isFinite(layer.clearance) &&
      layer.clearance >= layer.fabric.thickness / 2)
    )
      invalid(["clearance"], "clearance of at least half the fabric thickness");
    if (!(Number.isFinite(layer.stretch) && layer.stretch >= 0))
      invalid(["stretch"], "finite nonnegative stretch");
    const point: IAutoMovieVector3 | undefined = "type" in layer.at
      ? layer.at.offset
      : layer.at;
    if (point && !Number.isFinite(Math.hypot(point.x, point.y, point.z)))
      invalid(["at"], "a finite support position");
  }
  return errors;
}
