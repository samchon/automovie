import type { IAutoMovieEnvironmentOpeningFillModel } from "@automovie/interface";

import { AutoMovieEnvironmentFeature } from "../../primitives/AutoMovieEnvironmentFeature";

/** Bind the sill mount, passage site and controls. The compiler fits the frame to the cut. */
export function demandOpeningFill(
  fill: IAutoMovieEnvironmentOpeningFillModel,
): IAutoMovieEnvironmentOpeningFillModel {
  const { model, aperture, joints = [] } = fill;
  // Keep a missing model on the explicit fill for the compiler to diagnose.
  if (!model || !("part" in model)) return fill;
  return {
    ...fill,
    model: AutoMovieEnvironmentFeature.demand({ model, demand: {
      mount: "mount",
      ...(aperture === undefined
        ? {}
        : { sites: { [aperture]: { surface: "patch" } } }),
      ...(joints.length === 0
        ? {}
        : { controls: Object.fromEntries(joints.map((name) => [name, {}])) }),
    } }),
  };
}
