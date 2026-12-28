import type {
  IAutoMovieEnvironmentOpening,
  IAutoMovieEnvironmentOpeningFillModel,
} from "@automovie/interface";

import { demandModel } from "./demandModel";

/**
 * State what an opening demands of the part that fills it: a port `mount` for the middle
 * of the hole's foot, the site that a body passes, the controls that open it, and a width
 * and height within the stated cut.
 */
export function demandOpeningFill(
  fill: IAutoMovieEnvironmentOpeningFillModel,
  outline?: IAutoMovieEnvironmentOpening["outline"],
): IAutoMovieEnvironmentOpeningFillModel {
  const { model, aperture, joints = [] } = fill;
  return {
    ...fill,
    model: demandModel(model, {
      mount: "mount",
      ...(aperture === undefined
        ? {}
        : { sites: { [aperture]: { surface: "patch" } } }),
      ...(joints.length === 0
        ? {}
        : { controls: Object.fromEntries(joints.map((name) => [name, {}])) }),
      ...(outline?.length
        ? {
            maxSize: {
              x: reach(outline.map(({ x }) => x)),
              y: reach(outline.map(({ y }) => y)),
            },
          }
        : {}),
    }),
  };
}

function reach(values: readonly number[]): number {
  return Math.max(...values) - Math.min(...values);
}
