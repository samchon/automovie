import type {
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentOpeningFillModel,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createWindowArchetype } from "../building-openings/createWindowArchetype";

/**
 * A window as what fills an opening, whose sash the opening drives. Its frame is
 * as deep as the wall unless the author states another depth.
 */
export function declareBuildingWindow(
  location: IAutoMovieCompilerLocation | undefined,
  { window, open, id }: AutoMovieArchetypeEnvironment.IBuildingGlazedOpening,
  wallThickness: number,
  seed?: number,
): IAutoMovieEnvironmentOpeningFillModel {
  return {
    type: "model",
    model: createWindowArchetype(
      {
        ...window,
        id,
        location,
        build: { wall: wallThickness, ...window.build },
      },
      seed,
    ),
    aperture: "aperture",
    joints: ["sash"],
    ...(open === undefined ? {} : { values: { sash: open } }),
  };
}
