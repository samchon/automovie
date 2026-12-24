import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerScope,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionGarmentFit,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { withoutValue } from "../query-answer/withoutValue";
import type { IFittedGarmentLayer } from "./IFittedGarmentLayer";

/** Resolve a layer of a dressing in the lexical scope of the prop that wears it. */
export function readGarmentLayer(
  model: Pick<IAutoMovieCompilerModel, "product">,
  fit: Pick<IAutoMovieMotionGarmentFit, "dressing" | "layer">,
  path: (string | number)[],
  scope?: IAutoMovieCompilerScope["scope"],
): IAutoMovieResult<IFittedGarmentLayer, IAutoMovieCompilerFinding, null> {
  const { dressing } = fit;
  const selection: IAutoMovieCompilerSelection<"dressing"> = {
    target: "dressing",
    id: dressing.id,
    scope: dressing.type === "reference" ? (dressing.scope ?? scope) : scope,
  };
  const layers = model.product(selection, { type: "layers" });
  if (!layers.success) return withoutValue(layers);
  const layer = layers.value.find(({ id }) => id === fit.layer);
  if (!layer) return motionFailure("motion.soft", "reference", fit.layer, "a layer of the selected dressing",
    "The dressing has no layer with this id.", [...path, "layer"]);
  const { rest, cut: { topology } } = layer;
  if (!rest || !topology) return motionFailure("motion.soft", "unsupported", layer.id,
    "a sewn rest mesh with measured indexed compliance",
    "The selected layer lacks physical particles or their fabric law.", [...path, "layer"]);
  const wearer = model.product(selection, { type: "wearer" });
  if (!wearer.success) return withoutValue(wearer);
  return {
    success: true,
    value: {
      layer,
      topology,
      rest,
      joints: wearer.value.joints,
      frames: wearer.value.frames,
      inner: layers.value.slice(0, layers.value.indexOf(layer)).map(
        ({ id }) => id,
      ),
      nearest: Math.min(...layers.value.map(({ support }) => support.clearance)),
    },
  };
}
